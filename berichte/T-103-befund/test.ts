import { test, expect, type Page } from '@playwright/test';

// Ausgangsdaten laut docs/oberflaeche.md
const OFFEN = '2026-004';
const IN_ARBEIT = '2026-005';
const ABGESCHLOSSEN = '2026-003';

const GRUND = 'Verfahren ist erledigt';
const GRUND_10 = 'abcdefghij'; // genau 10 Zeichen (Grenzwert gültig)
const GRUND_9 = 'abcdefghi'; // 9 Zeichen (Grenzwert ungültig)

const MELDUNG_WEG = (von: string, nach: string) => `Der Wechsel von «${von}» zu «${nach}» ist nicht erlaubt.`;
const MELDUNG_GRUND = 'Die Begründung muss mindestens 10 Zeichen lang sein.';
const MELDUNG_LEITUNG = 'Nur die Leitung darf ein Dossier wieder öffnen.';

async function oeffnen(page: Page, nummer: string) {
  await page.goto('/');
  await page.getByTestId(`oeffnen-${nummer}`).click();
  await expect(page.getByTestId('detail')).toBeVisible();
}

async function aendern(page: Page, status: string, grund: string) {
  await page.getByTestId('status-neu').selectOption({ label: status });
  await page.getByTestId('status-grund').fill(grund);
  await page.getByTestId('status-aendern').click();
}

const zeilenStatus = (page: Page, nummer: string) =>
  page.getByTestId('dossier-zeile').filter({ has: page.getByTestId(`oeffnen-${nummer}`) }).getByTestId('zeile-status');

async function alsLeitung(page: Page) {
  await page.context().addCookies([{ name: 'rolle', value: 'Leitung', url: test.info().project.use.baseURL! }]);
}

async function holen(page: Page, nummer: string) {
  const antwort = await page.request.get(`/api/dossiers/${nummer}`);
  expect(antwort.status()).toBe(200);
  return antwort.json();
}

const setzen = (page: Page, nummer: string, status: string, grund?: string) =>
  page.request.post(`/api/dossiers/${nummer}/status`, { data: { status, grund } });

// Abgelehnt = 422 mit Meldung, und das Dossier (Status und Verlauf) ist unverändert (R5)
async function erwarteAblehnung(page: Page, nummer: string, status: string, grund: string | undefined, meldung?: string) {
  const vorher = await holen(page, nummer);
  const antwort = await setzen(page, nummer, status, grund);
  expect.soft(antwort.status(), `${vorher.status} -> ${status}`).toBe(422);
  if (meldung) expect.soft(await antwort.json()).toEqual({ fehler: meldung });
  const nachher = await holen(page, nummer);
  expect(nachher.status).toBe(vorher.status);
  expect(nachher.verlauf).toEqual(vorher.verlauf);
}

test('T-103 R1: Oberfläche führt Offen über In Arbeit nach Abgeschlossen', async ({ page }) => {
  await oeffnen(page, OFFEN);
  await aendern(page, 'In Arbeit', '');
  await expect(page.getByTestId('detail-status')).toHaveText('In Arbeit');
  await expect(zeilenStatus(page, OFFEN)).toHaveText('In Arbeit');
  await aendern(page, 'Abgeschlossen', GRUND);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
  await expect(zeilenStatus(page, OFFEN)).toHaveText('Abgeschlossen');
});

test('T-103 R1: Oberfläche lehnt Offen nach Abgeschlossen ab', async ({ page }) => {
  await oeffnen(page, OFFEN);
  await aendern(page, 'Abgeschlossen', GRUND);
  await expect(page.getByTestId('status-fehler')).toHaveText(MELDUNG_WEG('Offen', 'Abgeschlossen'));
  await expect(page.getByTestId('detail-status')).toHaveText('Offen');
});

test('T-103 R1: Schnittstelle lehnt übersprungene Schritte ab, auch für die Leitung', async ({ page }) => {
  await erwarteAblehnung(page, OFFEN, 'Abgeschlossen', GRUND, MELDUNG_WEG('Offen', 'Abgeschlossen'));
  await alsLeitung(page);
  await erwarteAblehnung(page, OFFEN, 'Abgeschlossen', GRUND, MELDUNG_WEG('Offen', 'Abgeschlossen'));
  await erwarteAblehnung(page, ABGESCHLOSSEN, 'Offen', GRUND, MELDUNG_WEG('Abgeschlossen', 'Offen'));
});

test('T-103 R1: Schnittstelle lehnt einen unbekannten Status ab', async ({ page }) => {
  await erwarteAblehnung(page, OFFEN, 'Archiviert', GRUND);
});

test('T-103 R2: Oberfläche lehnt 9 Zeichen ab und nimmt 10 Zeichen an', async ({ page }) => {
  await oeffnen(page, IN_ARBEIT);
  await aendern(page, 'Abgeschlossen', GRUND_9);
  await expect(page.getByTestId('status-fehler')).toHaveText(MELDUNG_GRUND);
  await expect(page.getByTestId('detail-status')).toHaveText('In Arbeit');
  await aendern(page, 'Abgeschlossen', GRUND_10);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
});

test('T-103 R2: Schnittstelle lehnt fehlende, leere und 9 Zeichen lange Begründung ab', async ({ page }) => {
  for (const grund of [undefined, '', GRUND_9]) {
    await erwarteAblehnung(page, IN_ARBEIT, 'Abgeschlossen', grund, MELDUNG_GRUND);
  }
});

test('T-103 R2: Schnittstelle nimmt genau 10 Zeichen an', async ({ page }) => {
  const antwort = await setzen(page, IN_ARBEIT, 'Abgeschlossen', GRUND_10);
  expect(antwort.ok()).toBe(true);
  expect((await holen(page, IN_ARBEIT)).status).toBe('Abgeschlossen');
});

test('T-103 R3: Oberfläche lässt die Sachbearbeitung nicht wieder öffnen', async ({ page }) => {
  await oeffnen(page, ABGESCHLOSSEN);
  await aendern(page, 'In Arbeit', GRUND);
  await expect(page.getByTestId('status-fehler')).toHaveText(MELDUNG_LEITUNG);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
});

test('T-103 R3: Oberfläche lässt die Leitung wieder öffnen', async ({ page }) => {
  await oeffnen(page, ABGESCHLOSSEN);
  await page.getByTestId('rolle').selectOption({ label: 'Leitung' });
  await aendern(page, 'In Arbeit', GRUND);
  await expect(page.getByTestId('detail-status')).toHaveText('In Arbeit');
  await expect(zeilenStatus(page, ABGESCHLOSSEN)).toHaveText('In Arbeit');
});

test('T-103 R3: nach dem Zurückwechseln auf Sachbearbeitung ist Wieder-Öffnen gesperrt', async ({ page }) => {
  await oeffnen(page, ABGESCHLOSSEN);
  await page.getByTestId('rolle').selectOption({ label: 'Leitung' });
  await page.getByTestId('rolle').selectOption({ label: 'Sachbearbeitung' });
  await aendern(page, 'In Arbeit', GRUND);
  await expect(page.getByTestId('status-fehler')).toHaveText(MELDUNG_LEITUNG);
  await expect(page.getByTestId('detail-status')).toHaveText('Abgeschlossen');
});

test('T-103 R3: Schnittstelle lehnt Wieder-Öffnen ohne Rollen-Cookie ab', async ({ page }) => {
  await erwarteAblehnung(page, ABGESCHLOSSEN, 'In Arbeit', GRUND, MELDUNG_LEITUNG);
});

test('T-103 R3: Schnittstelle lässt die Leitung wieder öffnen', async ({ page }) => {
  await alsLeitung(page);
  const antwort = await setzen(page, ABGESCHLOSSEN, 'In Arbeit', GRUND);
  expect(antwort.ok()).toBe(true);
  expect((await holen(page, ABGESCHLOSSEN)).status).toBe('In Arbeit');
});

test('T-103 R4: Oberfläche zeigt jede Änderung mit Status, Rolle und Begründung', async ({ page }) => {
  await oeffnen(page, OFFEN);
  const eintraege = page.getByTestId('verlauf-eintrag');
  await aendern(page, 'In Arbeit', 'Arbeit wird begonnen');
  await expect(eintraege.filter({ hasText: 'Offen → In Arbeit (Sachbearbeitung): Arbeit wird begonnen' })).toHaveCount(1);
  await aendern(page, 'Abgeschlossen', GRUND);
  await expect(eintraege.filter({ hasText: `In Arbeit → Abgeschlossen (Sachbearbeitung): ${GRUND}` })).toHaveCount(1);
  await page.getByTestId('rolle').selectOption({ label: 'Leitung' });
  await aendern(page, 'In Arbeit', 'Neue Unterlagen eingetroffen');
  await expect(eintraege.filter({ hasText: 'Abgeschlossen → In Arbeit (Leitung): Neue Unterlagen eingetroffen' })).toHaveCount(1);

  // Der Verlauf ist auch nach neuem Laden noch vollständig
  await oeffnen(page, OFFEN);
  await expect(eintraege).toHaveCount(3);
});

test('T-103 R4: Schnittstelle führt jede Änderung im Verlauf', async ({ page }) => {
  const vorher = (await holen(page, OFFEN)).verlauf;
  expect((await setzen(page, OFFEN, 'In Arbeit', 'Arbeit wird begonnen')).ok()).toBe(true);
  expect((await setzen(page, OFFEN, 'Abgeschlossen', GRUND)).ok()).toBe(true);
  await alsLeitung(page);
  expect((await setzen(page, OFFEN, 'In Arbeit', 'Neue Unterlagen eingetroffen')).ok()).toBe(true);

  const { verlauf } = await holen(page, OFFEN);
  expect(verlauf).toHaveLength(vorher.length + 3);
  for (const eintrag of [
    { von: 'Offen', nach: 'In Arbeit', rolle: 'Sachbearbeitung', grund: 'Arbeit wird begonnen' },
    { von: 'In Arbeit', nach: 'Abgeschlossen', rolle: 'Sachbearbeitung', grund: GRUND },
    { von: 'Abgeschlossen', nach: 'In Arbeit', rolle: 'Leitung', grund: 'Neue Unterlagen eingetroffen' },
  ]) {
    expect.soft(verlauf).toContainEqual(eintrag);
  }
});

test('T-103 R5: abgelehnte Änderungen in der Oberfläche ändern weder Status noch Verlauf noch Liste', async ({ page }) => {
  const faelle = [
    { nummer: OFFEN, alt: 'Offen', neu: 'Abgeschlossen', grund: GRUND },
    // Leere Begründung: der Grenzfall mit 9 Zeichen gehört zu R2, hier geht es um die Folgen einer Ablehnung
    { nummer: IN_ARBEIT, alt: 'In Arbeit', neu: 'Abgeschlossen', grund: '' },
    { nummer: ABGESCHLOSSEN, alt: 'Abgeschlossen', neu: 'In Arbeit', grund: GRUND },
  ];
  for (const { nummer, alt, neu, grund } of faelle) {
    await oeffnen(page, nummer);
    await expect(page.getByTestId('detail-status')).toHaveText(alt);
    const vorher = (await holen(page, nummer)).verlauf.length;
    await aendern(page, neu, grund);
    await expect(page.getByTestId('status-fehler')).not.toBeEmpty();

    await oeffnen(page, nummer); // neu geladen: zeigt den gespeicherten Stand
    await expect.soft(page.getByTestId('detail-status')).toHaveText(alt);
    await expect.soft(zeilenStatus(page, nummer)).toHaveText(alt);
    await expect.soft(page.getByTestId('verlauf-eintrag')).toHaveCount(vorher);
  }
});

test('T-103 R5: nach einer Ablehnung gelten die Regeln unverändert weiter', async ({ page }) => {
  // Ein abgelehnter Versuch darf keinen Zwischenschritt hinterlassen
  expect((await setzen(page, OFFEN, 'Abgeschlossen', GRUND)).status()).toBe(422);
  await erwarteAblehnung(page, OFFEN, 'Abgeschlossen', GRUND, MELDUNG_WEG('Offen', 'Abgeschlossen'));
  expect((await setzen(page, OFFEN, 'In Arbeit', 'Arbeit wird begonnen')).ok()).toBe(true);
  expect((await holen(page, OFFEN)).status).toBe('In Arbeit');
});
