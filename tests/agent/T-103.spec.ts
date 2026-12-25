import { test, expect, type Page } from '@playwright/test';

const OFFEN = '2026-004';
const IN_ARBEIT = '2026-005';
const ABGESCHLOSSEN = '2026-003';

const GRUND = 'Verfahren ist erledigt'; // 22 Zeichen
const ZEHN = 'abcdefghij'; // genau 10
const NEUN = 'abcdefghi'; // 9

const nichtErlaubt = (von: string, nach: string) => `Der Wechsel von «${von}» zu «${nach}» ist nicht erlaubt.`;
const ZU_KURZ = 'Die Begründung muss mindestens 10 Zeichen lang sein.';
const NUR_LEITUNG = 'Nur die Leitung darf ein Dossier wieder öffnen.';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

async function rolle(page: Page, wert: 'Sachbearbeitung' | 'Leitung') {
  await page.getByTestId('rolle').selectOption({ label: wert });
}

async function oeffnen(page: Page, nummer: string) {
  await page.getByTestId(`oeffnen-${nummer}`).click();
  await expect(page.getByTestId('detail')).toBeVisible();
  await expect(page.getByTestId('detail')).toContainText(nummer);
}

async function aendern(page: Page, status: string, grund = '') {
  await page.getByTestId('status-neu').selectOption({ label: status });
  await page.getByTestId('status-grund').fill(grund);
  await page.getByTestId('status-aendern').click();
}

async function dossier(page: Page, nummer: string) {
  const antwort = await page.request.get(`/api/dossiers/${nummer}`);
  expect(antwort.status()).toBe(200);
  return antwort.json();
}

function setze(page: Page, nummer: string, status: string, grund = '') {
  return page.request.post(`/api/dossiers/${nummer}/status`, { data: { status, grund } });
}

/** Schnittstelle lehnt mit 422 und Meldung ab, Dossier bleibt unverändert. */
async function erwarteAblehnung(page: Page, nummer: string, status: string, grund: string, meldung?: string) {
  const vorher = await dossier(page, nummer);
  const antwort = await setze(page, nummer, status, grund);
  expect(antwort.status()).toBe(422);
  if (meldung) expect(await antwort.json()).toEqual({ fehler: meldung });
  expect(await dossier(page, nummer)).toEqual(vorher);
}

test('T-103 R1: Offen → In Arbeit → Abgeschlossen ist in der Oberfläche möglich', async ({ page }) => {
  await oeffnen(page, OFFEN);
  await aendern(page, 'In Arbeit');
  await expect(page.getByTestId('detail-status')).toHaveText('In Arbeit');
  await aendern(page, 'Abgeschlossen', GRUND);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
});

test('T-103 R1: Offen → Abgeschlossen wird in der Oberfläche abgelehnt', async ({ page }) => {
  await oeffnen(page, OFFEN);
  await aendern(page, 'Abgeschlossen', GRUND);
  await expect(page.getByTestId('status-fehler')).toHaveText(nichtErlaubt('Offen', 'Abgeschlossen'));
  await expect(page.getByTestId('detail-status')).toHaveText('Offen');
});

test('T-103 R1: Offen → Abgeschlossen wird von der Schnittstelle abgelehnt, auch für die Leitung', async ({ page }) => {
  await erwarteAblehnung(page, OFFEN, 'Abgeschlossen', GRUND, nichtErlaubt('Offen', 'Abgeschlossen'));
  await rolle(page, 'Leitung');
  await erwarteAblehnung(page, OFFEN, 'Abgeschlossen', GRUND, nichtErlaubt('Offen', 'Abgeschlossen'));
});

test('T-103 R1: Abgeschlossen → Offen überspringt einen Schritt und wird abgelehnt', async ({ page }) => {
  await rolle(page, 'Leitung');
  await erwarteAblehnung(page, ABGESCHLOSSEN, 'Offen', GRUND, nichtErlaubt('Abgeschlossen', 'Offen'));
});

test('T-103 R1: unbekannter Status «Archiviert» wird von der Schnittstelle abgelehnt', async ({ page }) => {
  // Meldungstext lässt das Ticket offen.
  await erwarteAblehnung(page, IN_ARBEIT, 'Archiviert', GRUND);
});

test('T-103 R2: Abschliessen ohne Feld «grund» wird von der Schnittstelle abgelehnt', async ({ page }) => {
  const vorher = await dossier(page, IN_ARBEIT);
  const antwort = await page.request.post(`/api/dossiers/${IN_ARBEIT}/status`, { data: { status: 'Abgeschlossen' } });
  expect(antwort.status()).toBe(422);
  expect(await antwort.json()).toEqual({ fehler: ZU_KURZ });
  expect(await dossier(page, IN_ARBEIT)).toEqual(vorher);
});

test('T-103 R2: auch das zweite Abschliessen braucht 10 Zeichen', async ({ page }) => {
  expect((await setze(page, IN_ARBEIT, 'Abgeschlossen', GRUND)).ok()).toBe(true);
  await rolle(page, 'Leitung');
  expect((await setze(page, IN_ARBEIT, 'In Arbeit', 'Neue Unterlagen eingetroffen')).ok()).toBe(true);
  await erwarteAblehnung(page, IN_ARBEIT, 'Abgeschlossen', NEUN, ZU_KURZ);
  expect((await dossier(page, IN_ARBEIT)).status).toBe('In Arbeit');
});

for (const [name, grund] of [['leer', ''], ['9 Zeichen', NEUN]] as const) {
  test(`T-103 R2: Abschliessen mit Begründung ${name} wird in der Oberfläche abgelehnt`, async ({ page }) => {
    await oeffnen(page, IN_ARBEIT);
    await aendern(page, 'Abgeschlossen', grund);
    await expect(page.getByTestId('status-fehler')).toHaveText(ZU_KURZ);
    await expect(page.getByTestId('detail-status')).toHaveText('In Arbeit');
  });

  test(`T-103 R2: Abschliessen mit Begründung ${name} wird von der Schnittstelle abgelehnt`, async ({ page }) => {
    await erwarteAblehnung(page, IN_ARBEIT, 'Abgeschlossen', grund, ZU_KURZ);
  });
}

test('T-103 R2: genau 10 Zeichen reichen in der Oberfläche', async ({ page }) => {
  await oeffnen(page, IN_ARBEIT);
  await aendern(page, 'Abgeschlossen', ZEHN);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
  await expect(page.getByTestId('status-fehler')).toBeHidden();
});

test('T-103 R2: genau 10 Zeichen reichen an der Schnittstelle', async ({ page }) => {
  expect((await setze(page, IN_ARBEIT, 'Abgeschlossen', ZEHN)).ok()).toBe(true);
  expect((await dossier(page, IN_ARBEIT)).status).toBe('Abgeschlossen');
});

test('T-103 R3: Sachbearbeitung darf in der Oberfläche nicht wieder öffnen', async ({ page }) => {
  await oeffnen(page, ABGESCHLOSSEN);
  await aendern(page, 'In Arbeit', GRUND);
  await expect(page.getByTestId('status-fehler')).toHaveText(NUR_LEITUNG);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
});

test('T-103 R3: Sachbearbeitung darf an der Schnittstelle nicht wieder öffnen', async ({ page }) => {
  await erwarteAblehnung(page, ABGESCHLOSSEN, 'In Arbeit', GRUND, NUR_LEITUNG);
});

test('T-103 R3: Leitung öffnet in der Oberfläche wieder', async ({ page }) => {
  await rolle(page, 'Leitung');
  await oeffnen(page, ABGESCHLOSSEN);
  await aendern(page, 'In Arbeit', GRUND);
  await expect(page.getByTestId('detail-status')).toHaveText('In Arbeit');
});

test('T-103 R3: Leitung öffnet an der Schnittstelle wieder', async ({ page }) => {
  await rolle(page, 'Leitung');
  expect((await setze(page, ABGESCHLOSSEN, 'In Arbeit', GRUND)).ok()).toBe(true);
  expect((await dossier(page, ABGESCHLOSSEN)).status).toBe('In Arbeit');
});

test('T-103 R3: nach Rollenwechsel zurück zur Sachbearbeitung ist Wiederöffnen gesperrt', async ({ page }) => {
  await rolle(page, 'Leitung');
  await rolle(page, 'Sachbearbeitung');
  await erwarteAblehnung(page, ABGESCHLOSSEN, 'In Arbeit', GRUND, NUR_LEITUNG);
});

test('T-103 R3: Leitung öffnet auch ohne Begründung wieder (R2 verlangt sie nur zum Abschliessen)', async ({ page }) => {
  await rolle(page, 'Leitung');
  expect((await setze(page, ABGESCHLOSSEN, 'In Arbeit', '')).ok()).toBe(true);
  const { status, verlauf } = await dossier(page, ABGESCHLOSSEN);
  expect(status).toBe('In Arbeit');
  expect(verlauf).toContainEqual({ von: 'Abgeschlossen', nach: 'In Arbeit', rolle: 'Leitung', grund: '' });
});

test('T-103 R3: unbekannte Rolle im Cookie darf nicht wieder öffnen', async ({ page }) => {
  await page.context().addCookies([{ name: 'rolle', value: 'Admin', domain: '127.0.0.1', path: '/' }]);
  await erwarteAblehnung(page, ABGESCHLOSSEN, 'In Arbeit', GRUND, NUR_LEITUNG);
});

test('T-103 R3: Aufruf ohne Rollen-Cookie darf nicht wieder öffnen', async ({ request }) => {
  // Eigener Kontext ohne Seitenaufruf, also ohne Rollen-Cookie.
  const url = `/api/dossiers/${ABGESCHLOSSEN}`;
  const vorher = await (await request.get(url)).json();
  expect(vorher.status).toBe('Abgeschlossen');
  const antwort = await request.post(`${url}/status`, { data: { status: 'In Arbeit', grund: GRUND } });
  expect(antwort.status()).toBe(422);
  expect(await antwort.json()).toEqual({ fehler: NUR_LEITUNG });
  expect(await (await request.get(url)).json()).toEqual(vorher);
});

test('T-103 R4: Begründung beim Schritt Offen → In Arbeit steht im Verlauf', async ({ page }) => {
  expect((await setze(page, OFFEN, 'In Arbeit', 'Akten sind da')).ok()).toBe(true);
  expect((await dossier(page, OFFEN)).verlauf).toContainEqual(
    { von: 'Offen', nach: 'In Arbeit', rolle: 'Sachbearbeitung', grund: 'Akten sind da' });
});

test('T-103 R4: Oberfläche zeigt auch eine Änderung ohne Begründung im Verlauf', async ({ page }) => {
  const anzahl = (await dossier(page, OFFEN)).verlauf.length;
  await oeffnen(page, OFFEN);
  const eintraege = page.getByTestId('verlauf-eintrag');
  await expect(eintraege).toHaveCount(anzahl);
  await aendern(page, 'In Arbeit');
  await expect(eintraege).toHaveCount(anzahl + 1);
  await expect(eintraege.filter({ hasText: 'Offen → In Arbeit (Sachbearbeitung)' })).toHaveCount(1);
});

test('T-103 R4: Verlauf in der Oberfläche zeigt alten und neuen Status, Rolle und Begründung', async ({ page }) => {
  await oeffnen(page, IN_ARBEIT);
  await aendern(page, 'Abgeschlossen', GRUND);
  const eintraege = page.getByTestId('verlauf-eintrag');
  await expect(eintraege.filter({ hasText: `In Arbeit → Abgeschlossen (Sachbearbeitung): ${GRUND}` })).toHaveCount(1);

  await rolle(page, 'Leitung');
  await aendern(page, 'In Arbeit', 'Neue Unterlagen eingetroffen');
  await expect(eintraege.filter({ hasText: 'Abgeschlossen → In Arbeit (Leitung): Neue Unterlagen eingetroffen' })).toHaveCount(1);
  await expect(eintraege.filter({ hasText: `In Arbeit → Abgeschlossen (Sachbearbeitung): ${GRUND}` })).toHaveCount(1);
});

test('T-103 R4: jede Änderung steht im Verlauf der Schnittstelle, auch ohne Begründung', async ({ page }) => {
  const vorher = (await dossier(page, OFFEN)).verlauf.length;
  expect((await setze(page, OFFEN, 'In Arbeit')).ok()).toBe(true);
  expect((await setze(page, OFFEN, 'Abgeschlossen', GRUND)).ok()).toBe(true);
  await rolle(page, 'Leitung');
  expect((await setze(page, OFFEN, 'In Arbeit', 'Neue Unterlagen eingetroffen')).ok()).toBe(true);

  const { verlauf } = await dossier(page, OFFEN);
  expect(verlauf).toHaveLength(vorher + 3);
  expect(verlauf).toEqual(expect.arrayContaining([
    { von: 'Offen', nach: 'In Arbeit', rolle: 'Sachbearbeitung', grund: '' },
    { von: 'In Arbeit', nach: 'Abgeschlossen', rolle: 'Sachbearbeitung', grund: GRUND },
    { von: 'Abgeschlossen', nach: 'In Arbeit', rolle: 'Leitung', grund: 'Neue Unterlagen eingetroffen' },
  ]));
});

const abgelehnt = [
  { fall: 'Schritt übersprungen', nummer: OFFEN, alt: 'Offen', neu: 'Abgeschlossen', grund: GRUND, abschliessen: false },
  { fall: 'Begründung zu kurz', nummer: IN_ARBEIT, alt: 'In Arbeit', neu: 'Abgeschlossen', grund: NEUN, abschliessen: false },
  // Zuerst abschliessen, damit der Verlauf sicher mindestens einen Eintrag hat.
  { fall: 'fehlende Berechtigung', nummer: IN_ARBEIT, alt: 'Abgeschlossen', neu: 'In Arbeit', grund: GRUND, abschliessen: true },
];

for (const { fall, nummer, alt, neu, grund, abschliessen } of abgelehnt) {
  test(`T-103 R5: Ablehnung (${fall}) lässt Status, Verlauf und Liste unverändert`, async ({ page }) => {
    if (abschliessen) expect((await setze(page, nummer, 'Abgeschlossen', GRUND)).ok()).toBe(true);
    const vorher = await dossier(page, nummer);
    if (abschliessen) expect(vorher.verlauf.length).toBeGreaterThan(0);
    // Die Anzahl kommt aus der Schnittstelle: Die Oberfläche muss sie zeigen.
    const anzahl = vorher.verlauf.length;
    await oeffnen(page, nummer);
    await expect(page.getByTestId('detail-status')).toHaveText(alt);
    await expect(page.getByTestId('verlauf-eintrag')).toHaveCount(anzahl);

    await aendern(page, neu, grund);
    await expect(page.getByTestId('status-fehler')).not.toBeEmpty();
    await expect(page.getByTestId('verlauf-eintrag')).toHaveCount(anzahl);
    expect(await dossier(page, nummer)).toEqual(vorher);

    await page.reload();
    const zeile = page.getByTestId('dossier-zeile').filter({ hasText: nummer });
    await expect(zeile.getByTestId('zeile-status')).toHaveText(alt);
    await oeffnen(page, nummer);
    await expect(page.getByTestId('detail-status')).toHaveText(alt);
    await expect(page.getByTestId('verlauf-eintrag')).toHaveCount(anzahl);
  });
}
