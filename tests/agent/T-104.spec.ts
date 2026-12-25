import { test, expect, type Page } from '@playwright/test';

// Ausgangsdaten laut docs/oberflaeche.md:
// 2026-005 Mietzinserhöhung Bahnhofstrasse (In Arbeit)
// 2026-004 Überbauung Seestrasse           (Offen)
// 2026-003 Einsprache Parkplatz            (Abgeschlossen)
// 2026-002 Überprüfung Mietvertrag         (In Arbeit)
// 2026-001 Baugesuch Lindenweg             (Offen)
const ALLE = ['2026-001', '2026-002', '2026-003', '2026-004', '2026-005'];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dossier-zeile')).toHaveCount(5);
});

async function suchen(page: Page, begriff: string, status = 'Alle') {
  await page.getByTestId('suche').fill(begriff);
  await page.getByTestId('filter-status').selectOption({ label: status });
  await page.getByTestId('suchen').click();
}

// Prüft Trefferzahl, Zeilen (Reihenfolge ist im Ticket nicht geregelt) und Leermeldung.
async function erwarte(page: Page, nummern: string[]) {
  await expect(page.getByTestId('treffer')).toHaveText(`${nummern.length} Treffer`);
  await expect
    .poll(async () => (await page.getByTestId('zeile-nummer').allTextContents()).map((t) => t.trim()).sort())
    .toEqual([...nummern].sort());
  if (nummern.length === 0) {
    await expect(page.getByTestId('liste-leer')).toBeVisible();
    await expect(page.getByTestId('liste-leer')).toHaveText('Keine Dossiers gefunden.');
  } else {
    await expect(page.getByTestId('liste-leer')).toBeHidden();
    await expect(page.getByText('Keine Dossiers gefunden.')).toBeHidden();
  }
}

const suchfaelle: { regel: string; fall: string; begriff: string; nummern: string[] }[] = [
  { regel: 'R1', fall: 'Teil der Nummer', begriff: '004', nummern: ['2026-004'] },
  { regel: 'R1', fall: 'Teil der Nummer mit Bindestrich', begriff: '6-00', nummern: ALLE.slice() },
  { regel: 'R1', fall: 'ganze Nummer', begriff: '2026-001', nummern: ['2026-001'] },
  { regel: 'R1', fall: 'Wortteil mitten im Titel', begriff: 'strasse', nummern: ['2026-004', '2026-005'] },
  { regel: 'R1', fall: 'Titelende', begriff: 'platz', nummern: ['2026-003'] },
  { regel: 'R1', fall: 'klein geschrieben', begriff: 'mietvertrag', nummern: ['2026-002'] },
  { regel: 'R1', fall: 'gross geschrieben', begriff: 'BAUGESUCH', nummern: ['2026-001'] },
  { regel: 'R1', fall: 'kleiner Umlaut findet grossen', begriff: 'über', nummern: ['2026-002', '2026-004'] },
  { regel: 'R1', fall: 'grosser Umlaut findet kleinen', begriff: 'ERHÖHUNG', nummern: ['2026-005'] },
  { regel: 'R1', fall: 'kein Treffer', begriff: 'Zonenplan', nummern: [] },
  // Sonderzeichen gelten wörtlich: keine Nummer und kein Titel enthält «.», «&» oder «#».
  { regel: 'R1', fall: 'Punkt ist kein Platzhalter', begriff: '.', nummern: [] },
  { regel: 'R1', fall: 'Begriff wird bei & nicht abgeschnitten', begriff: 'strasse&x', nummern: [] },
  { regel: 'R1', fall: 'Begriff wird bei # nicht abgeschnitten', begriff: 'strasse#x', nummern: [] },
  { regel: 'R4', fall: 'Leerzeichen am Anfang', begriff: '   Parkplatz', nummern: ['2026-003'] },
  { regel: 'R4', fall: 'Leerzeichen am Ende', begriff: 'Parkplatz   ', nummern: ['2026-003'] },
  { regel: 'R4', fall: 'Leerzeichen beidseits um eine Nummer', begriff: ' 2026-004 ', nummern: ['2026-004'] },
  { regel: 'R4', fall: 'Leerzeichen innen bleibt erhalten', begriff: ' Einsprache Parkplatz ', nummern: ['2026-003'] },
];

for (const { regel, fall, begriff, nummern } of suchfaelle) {
  test(`T-104 ${regel}: ${fall} («${begriff}»)`, async ({ page }) => {
    // Erwartet die Suche alle fünf, zuerst einschränken, damit die Prüfung nicht den Ausgangszustand trifft.
    if (nummern.length === ALLE.length) {
      await suchen(page, 'Parkplatz');
      await erwarte(page, ['2026-003']);
    }
    await suchen(page, begriff);
    await erwarte(page, nummern);
  });
}

test('T-104 R4: nur Leerzeichen gilt als leerer Suchbegriff', async ({ page }) => {
  await suchen(page, 'Parkplatz');
  await erwarte(page, ['2026-003']);
  await suchen(page, '   ');
  await erwarte(page, ALLE);
});

const filterfaelle: { status: string; begriff: string; nummern: string[] }[] = [
  { status: 'Offen', begriff: '', nummern: ['2026-001', '2026-004'] },
  { status: 'In Arbeit', begriff: '', nummern: ['2026-002', '2026-005'] },
  { status: 'Abgeschlossen', begriff: '', nummern: ['2026-003'] },
  // «strasse» trifft 004 (Offen) und 005 (In Arbeit)
  { status: 'Offen', begriff: 'strasse', nummern: ['2026-004'] },
  { status: 'In Arbeit', begriff: 'strasse', nummern: ['2026-005'] },
  { status: 'Abgeschlossen', begriff: 'strasse', nummern: [] },
  // Treffer über die Nummer und Status
  { status: 'In Arbeit', begriff: '002', nummern: ['2026-002'] },
  { status: 'Offen', begriff: '002', nummern: [] },
  // Kombination mit R4
  { status: 'Offen', begriff: '  ÜBER  ', nummern: ['2026-004'] },
];

for (const { status, begriff, nummern } of filterfaelle) {
  test(`T-104 R2: Suche «${begriff}» mit Status ${status}`, async ({ page }) => {
    await suchen(page, begriff, status);
    await erwarte(page, nummern);
  });
}

test('T-104 R2: Status zurück auf Alle behält nur die Suche', async ({ page }) => {
  await suchen(page, 'strasse', 'Offen');
  await erwarte(page, ['2026-004']);
  await suchen(page, 'strasse', 'Alle');
  await erwarte(page, ['2026-004', '2026-005']);
});

test('T-104 R3: Zahl steht schon beim ersten Laden da', async ({ page }) => {
  await erwarte(page, ALLE);
});

test('T-104 R1: neu erfasstes Dossier wird gefunden und mitgezählt (R3)', async ({ page }) => {
  await page.getByTestId('neu-nummer').fill('2026-006');
  await page.getByTestId('neu-titel').fill('Rekurs Gartenweg');
  // Auf das Speichern warten, damit die Suche nicht zu früh startet.
  const gespeichert = page.waitForResponse(
    (r) => r.url().endsWith('/api/dossiers') && r.request().method() === 'POST',
  );
  await page.getByTestId('neu-speichern').click();
  expect((await gespeichert).status()).toBe(201);

  await suchen(page, 'gartenweg');
  await erwarte(page, ['2026-006']);
  await suchen(page, '');
  await erwarte(page, [...ALLE, '2026-006']);
});

test('T-104 R3: Zahl steht über der Liste', async ({ page }) => {
  await suchen(page, 'strasse');
  await erwarte(page, ['2026-004', '2026-005']);
  const zahl = await page.getByTestId('treffer').boundingBox();
  const zeile = await page.getByTestId('dossier-zeile').first().boundingBox();
  expect(zahl!.y + zahl!.height).toBeLessThanOrEqual(zeile!.y);
});

test('T-104 R3: Leermeldung verschwindet bei der nächsten Suche mit Treffern', async ({ page }) => {
  await suchen(page, 'Zonenplan');
  await erwarte(page, []);
  await suchen(page, '');
  await erwarte(page, ALLE);
});

// Schnittstelle: dieselben Regeln ohne Oberfläche
const apifaelle: { regel: string; suche: string; status: string; nummern: string[] }[] = [
  { regel: 'R1', suche: 'ÜBER', status: '', nummern: ['2026-002', '2026-004'] },
  { regel: 'R2', suche: 'strasse', status: 'Offen', nummern: ['2026-004'] },
  { regel: 'R3', suche: 'Zonenplan', status: '', nummern: [] },
  { regel: 'R4', suche: '  Parkplatz  ', status: '', nummern: ['2026-003'] },
];

for (const { regel, suche, status, nummern } of apifaelle) {
  test(`T-104 ${regel}: Schnittstelle mit suche=«${suche}» status=«${status}»`, async ({ page }) => {
    const antwort = await page.request.get('/api/dossiers', { params: { suche, status } });
    expect(antwort.status()).toBe(200);
    const inhalt = await antwort.json();
    expect(inhalt.treffer).toBe(nummern.length);
    expect(inhalt.dossiers.map((d: { nummer: string }) => d.nummer).sort()).toEqual(nummern);
  });
}
