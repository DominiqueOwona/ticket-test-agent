import { test, expect, type Page } from '@playwright/test';

const FORMAT = 'Die Nummer muss das Format JJJJ-NNN haben.';
const TITEL = 'Der Titel muss 3 bis 80 Zeichen lang sein.';
const vergeben = (nummer: string) => `Die Nummer ${nummer} ist bereits vergeben.`;

// Ausgangsbestand laut docs/oberflaeche.md
const BESTAND = ['2026-005', '2026-004', '2026-003', '2026-002', '2026-001'];

async function erfassen(page: Page, nummer: string, titel: string) {
  await page.getByTestId('neu-nummer').fill(nummer);
  await page.getByTestId('neu-titel').fill(titel);
  await page.getByTestId('neu-speichern').click();
}

async function erwarteUnveraendert(page: Page) {
  await page.reload();
  await expect(page.getByTestId('zeile-nummer')).toHaveText(BESTAND);
}

async function erwarteZuoberst(page: Page, nummer: string, titel: string) {
  const zeilen = page.getByTestId('dossier-zeile');
  await expect(zeilen).toHaveCount(BESTAND.length + 1);
  await expect(zeilen.first().getByTestId('zeile-nummer')).toHaveText(nummer);
  await expect(zeilen.first().getByTestId('zeile-titel')).toHaveText(titel);
  await expect(zeilen.first().getByTestId('zeile-status')).toHaveText('Offen');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('zeile-nummer')).toHaveText(BESTAND);
});

test('T-102 R1: gültige Nummer im Format JJJJ-NNN wird angenommen', async ({ page }) => {
  await erfassen(page, '2026-006', 'Neues Baugesuch');
  await erwarteZuoberst(page, '2026-006', 'Neues Baugesuch');
});

const falscheNummern: [string, string][] = [
  ['leer', ''],
  ['Jahr dreistellig', '202-006'],
  ['Jahr fünfstellig', '12026-006'],
  ['Laufnummer zweistellig', '2026-06'],
  ['Laufnummer vierstellig', '2026-0006'],
  ['ohne Bindestrich', '2026006'],
  ['Schrägstrich', '2026/006'],
  ['Buchstaben im Jahr', 'ABCD-006'],
  ['Buchstaben in der Laufnummer', '2026-ABC'],
  ['Zusatz hinten', '2026-006a'],
  ['Zusatz vorne', 'a2026-006'],
  ['Leerzeichen innen', '2026 -006'],
];

for (const [fall, nummer] of falscheNummern) {
  test(`T-102 R1: Nummer abgelehnt (${fall})`, async ({ page }) => {
    await erfassen(page, nummer, 'Neues Baugesuch');
    await expect(page.getByTestId('neu-fehler')).toHaveText(FORMAT);
    await erwarteUnveraendert(page);
  });
}

test('T-102 R1: gültige Nummer mit älterem Jahr und anderer Laufnummer wird angenommen', async ({ page }) => {
  await erfassen(page, '1999-123', 'Altes Baugesuch');
  await erwarteZuoberst(page, '1999-123', 'Altes Baugesuch');
});

test('T-102 R2: Nummer eines abgeschlossenen Dossiers ist vergeben', async ({ page }) => {
  await erfassen(page, '2026-003', 'Anderer Titel');
  await expect(page.getByTestId('neu-fehler')).toHaveText(vergeben('2026-003'));
  await erwarteUnveraendert(page);
  const zeile = page.getByTestId('dossier-zeile').filter({ hasText: '2026-003' });
  await expect(zeile.getByTestId('zeile-titel')).toHaveText('Einsprache Parkplatz');
  await expect(zeile.getByTestId('zeile-status')).toHaveText('Abgeschlossen');
});

test('T-102 R2: vorhandene Nummer wird abgelehnt, das bestehende Dossier bleibt unverändert', async ({ page }) => {
  await erfassen(page, '2026-001', 'Anderer Titel');
  await expect(page.getByTestId('neu-fehler')).toHaveText(vergeben('2026-001'));
  await erwarteUnveraendert(page);
  await expect(page.getByTestId('zeile-titel').last()).toHaveText('Baugesuch Lindenweg');
});

test('T-102 R2: soeben erfasste Nummer ist beim zweiten Mal vergeben', async ({ page }) => {
  await erfassen(page, '2026-006', 'Erstes Dossier');
  await erwarteZuoberst(page, '2026-006', 'Erstes Dossier');
  await erfassen(page, '2026-006', 'Zweites Dossier');
  await expect(page.getByTestId('neu-fehler')).toHaveText(vergeben('2026-006'));
  await page.reload();
  await erwarteZuoberst(page, '2026-006', 'Erstes Dossier');
});

// R3, Grenzwerte: 2 ungültig, 3 gültig, 80 gültig, 81 ungültig
const gueltigeTitel: [string, string, string][] = [
  ['3 Zeichen', 'Abc', 'Abc'],
  ['80 Zeichen', 'x'.repeat(80), 'x'.repeat(80)],
  ['3 Zeichen plus Randleerzeichen', '  Abc  ', 'Abc'],
  ['80 Zeichen plus Randleerzeichen', `  ${'y'.repeat(80)}  `, 'y'.repeat(80)],
  ['3 Zeichen mit innerem Leerzeichen', 'A c', 'A c'],
  ['80 Umlaute', 'ü'.repeat(80), 'ü'.repeat(80)],
];

for (const [fall, eingabe, angezeigt] of gueltigeTitel) {
  test(`T-102 R3: Titel angenommen (${fall})`, async ({ page }) => {
    await erfassen(page, '2026-006', eingabe);
    await erwarteZuoberst(page, '2026-006', angezeigt);
  });
}

const falscheTitel: [string, string][] = [
  ['leer', ''],
  ['2 Zeichen', 'Ab'],
  ['81 Zeichen', 'x'.repeat(81)],
  ['nur Leerzeichen', '     '],
  ['2 Zeichen plus Randleerzeichen', '  Ab  '],
  ['81 Zeichen mit innerem Leerzeichen', `${'x'.repeat(40)} ${'x'.repeat(40)}`],
  ['2 Umlaute', 'Ää'],
];

for (const [fall, titel] of falscheTitel) {
  test(`T-102 R3: Titel abgelehnt (${fall})`, async ({ page }) => {
    await erfassen(page, '2026-006', titel);
    await expect(page.getByTestId('neu-fehler')).toHaveText(TITEL);
    await erwarteUnveraendert(page);
  });
}

test('T-102 R3: nach abgelehntem Titel kann dieselbe Nummer korrigiert erfasst werden', async ({ page }) => {
  await erfassen(page, '2026-006', 'Ab');
  await expect(page.getByTestId('neu-fehler')).toHaveText(TITEL);
  await erfassen(page, '2026-006', 'Abc');
  await erwarteZuoberst(page, '2026-006', 'Abc');
});

test('T-102 R4: neues Dossier steht zuoberst, auch mit tieferer Nummer als der Bestand', async ({ page }) => {
  await erfassen(page, '2025-001', 'Nachtrag aus dem Vorjahr');
  await erwarteZuoberst(page, '2025-001', 'Nachtrag aus dem Vorjahr');
});

test('T-102 R4: neues Dossier steht auch nach neuem Laden zuoberst', async ({ page }) => {
  await erfassen(page, '2025-001', 'Nachtrag aus dem Vorjahr');
  await expect(page.getByTestId('dossier-zeile')).toHaveCount(BESTAND.length + 1);
  await page.reload();
  await erwarteZuoberst(page, '2025-001', 'Nachtrag aus dem Vorjahr');
});

test('T-102 R4: das zuletzt erfasste von zwei neuen Dossiers steht zuoberst', async ({ page }) => {
  await erfassen(page, '2026-006', 'Erstes Dossier');
  await expect(page.getByTestId('dossier-zeile')).toHaveCount(BESTAND.length + 1);
  await erfassen(page, '2025-001', 'Zweites Dossier');
  await expect(page.getByTestId('dossier-zeile')).toHaveCount(BESTAND.length + 2);
  await page.reload();
  await expect(page.getByTestId('zeile-nummer')).toHaveText(['2025-001', '2026-006', ...BESTAND]);
  await expect(page.getByTestId('zeile-status').first()).toHaveText('Offen');
});

test('T-102 R5: Dossier ist nach neuem Laden und über die Schnittstelle vorhanden', async ({ page }) => {
  await erfassen(page, '2026-006', 'Gespeichertes Dossier');
  await expect(page.getByTestId('dossier-zeile')).toHaveCount(BESTAND.length + 1);
  await page.reload();
  await erwarteZuoberst(page, '2026-006', 'Gespeichertes Dossier');

  const antwort = await page.request.get('/api/dossiers/2026-006');
  expect(antwort.status()).toBe(200);
  expect(await antwort.json()).toMatchObject({ nummer: '2026-006', titel: 'Gespeichertes Dossier', status: 'Offen' });
});

const apiAblehnungen: [string, string, string, string, string][] = [
  ['R1', 'falsches Format', '2026-6', 'Neues Baugesuch', FORMAT],
  ['R2', 'doppelte Nummer', '2026-001', 'Anderer Titel', vergeben('2026-001')],
  ['R3', 'Titel mit 2 Zeichen und Randleerzeichen', '2026-006', '  Ab  ', TITEL],
  ['R3', 'Titel mit 81 Zeichen', '2026-006', 'x'.repeat(81), TITEL],
];

for (const [regel, fall, nummer, titel, meldung] of apiAblehnungen) {
  test(`T-102 ${regel}: Schnittstelle lehnt ab (${fall})`, async ({ page }) => {
    const antwort = await page.request.post('/api/dossiers', { data: { nummer, titel } });
    expect(antwort.status()).toBe(422);
    expect(await antwort.json()).toEqual({ fehler: meldung });
    await erwarteUnveraendert(page);
  });
}
