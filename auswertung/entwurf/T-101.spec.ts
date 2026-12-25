import { test, expect, type Page } from '@playwright/test';

const FEHLER = 'Die Frist muss zwischen 1 und 90 Tagen liegen.';

async function berechne(page: Page, zustellung: string, tage: number) {
  await page.getByTestId('frist-zustellung').fill(zustellung);
  await page.getByTestId('frist-tage').fill(String(tage));
  await page.getByTestId('frist-berechnen').click();
}

type Fall = {
  regel: string;
  name: string;
  zustellung: string; // Wochentag im Kommentar
  tage: number;
  ablauf: string;
  verschoben: boolean;
};

const faelle: Fall[] = [
  // R1: Zustellungstag zählt nicht mit
  { regel: 'R1', name: '1 Tag: Folgetag', zustellung: '2026-03-02' /* Mo */, tage: 1, ablauf: '03.03.2026' /* Di */, verschoben: false },
  { regel: 'R1', name: '10 Tage', zustellung: '2026-03-02' /* Mo */, tage: 10, ablauf: '12.03.2026' /* Do */, verschoben: false },
  { regel: 'R1', name: 'Schalttag', zustellung: '2028-02-28' /* Mo */, tage: 1, ablauf: '29.02.2028' /* Di */, verschoben: false },
  { regel: 'R1', name: 'über die Umstellung auf Sommerzeit', zustellung: '2026-03-27' /* Fr */, tage: 4, ablauf: '31.03.2026' /* Di */, verschoben: false },
  { regel: 'R1', name: 'über die Umstellung auf Winterzeit', zustellung: '2026-10-23' /* Fr */, tage: 3, ablauf: '26.10.2026' /* Mo */, verschoben: false },

  // R2: Wochenende, Grenzen auf beiden Seiten
  { regel: 'R2', name: 'Freitag bleibt', zustellung: '2026-03-02' /* Mo */, tage: 4, ablauf: '06.03.2026' /* Fr */, verschoben: false },
  { regel: 'R2', name: 'Samstag auf Montag', zustellung: '2026-03-02' /* Mo */, tage: 5, ablauf: '09.03.2026' /* Sa 07.03. -> Mo */, verschoben: true },
  { regel: 'R2', name: 'Sonntag auf Montag', zustellung: '2026-03-02' /* Mo */, tage: 6, ablauf: '09.03.2026' /* So 08.03. -> Mo */, verschoben: true },
  { regel: 'R2', name: 'Montag bleibt', zustellung: '2026-03-02' /* Mo */, tage: 7, ablauf: '09.03.2026' /* Mo */, verschoben: false },

  // R3: jeder Feiertag an einem Werktag
  { regel: 'R3', name: '1. Januar (Donnerstag), danach 2. Januar und Wochenende', zustellung: '2025-12-31' /* Mi */, tage: 1, ablauf: '05.01.2026' /* Mo */, verschoben: true },
  { regel: 'R3', name: '2. Januar (Freitag)', zustellung: '2026-01-01' /* Do */, tage: 1, ablauf: '05.01.2026' /* Mo */, verschoben: true },
  { regel: 'R3', name: '1. August (Dienstag)', zustellung: '2028-07-31' /* Mo */, tage: 1, ablauf: '02.08.2028' /* Mi */, verschoben: true },
  { regel: 'R3', name: '1. August (Freitag)', zustellung: '2025-07-31' /* Do */, tage: 1, ablauf: '04.08.2025' /* Mo */, verschoben: true },
  { regel: 'R3', name: '25. Dezember (Freitag)', zustellung: '2026-12-24' /* Do */, tage: 1, ablauf: '28.12.2026' /* Mo */, verschoben: true },
  { regel: 'R3', name: '26. Dezember (Freitag)', zustellung: '2025-12-25' /* Do */, tage: 1, ablauf: '29.12.2025' /* Mo */, verschoben: true },
  { regel: 'R3', name: '24. Dezember ist kein Feiertag', zustellung: '2026-12-23' /* Mi */, tage: 1, ablauf: '24.12.2026' /* Do */, verschoben: false },
  { regel: 'R3', name: '31. Dezember ist kein Feiertag', zustellung: '2026-12-30' /* Mi */, tage: 1, ablauf: '31.12.2026' /* Do */, verschoben: false },

  // R4: Verschiebung bis zum Werktag
  { regel: 'R4', name: 'Kette Feiertag, Feiertag (Mo, Di)', zustellung: '2028-12-22' /* Fr */, tage: 3, ablauf: '27.12.2028' /* Mi */, verschoben: true },
  { regel: 'R4', name: 'Kette Wochenende in Weihnachtsfeiertage', zustellung: '2028-12-22' /* Fr */, tage: 1, ablauf: '27.12.2028' /* Sa -> Mi */, verschoben: true },
  { regel: 'R4', name: 'Kette über den Jahreswechsel', zustellung: '2026-12-31' /* Do */, tage: 1, ablauf: '04.01.2027' /* Fr 1.1., Sa 2.1., So -> Mo */, verschoben: true },
  { regel: 'R4', name: 'Neujahr Montag und Dienstag', zustellung: '2028-12-29' /* Fr */, tage: 3, ablauf: '03.01.2029' /* Mo 1.1., Di 2.1. -> Mi */, verschoben: true },

  // R5: Grenzwerte innerhalb des Bereichs (1 Tag: siehe R1)
  { regel: 'R5', name: '90 Tage sind erlaubt', zustellung: '2026-03-03' /* Di */, tage: 90, ablauf: '01.06.2026' /* Mo */, verschoben: false },
  { regel: 'R5', name: '89 Tage sind erlaubt, Ende am Sonntag', zustellung: '2026-03-03' /* Di */, tage: 89, ablauf: '01.06.2026' /* So 31.05. -> Mo */, verschoben: true },
];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

for (const f of faelle) {
  test(`T-101 ${f.regel}: ${f.name} (${f.zustellung} + ${f.tage})`, async ({ page }) => {
    await berechne(page, f.zustellung, f.tage);
    await expect(page.getByTestId('frist-ergebnis')).toHaveText(
      `Frist läuft ab am ${f.ablauf}${f.verschoben ? ' (verschoben)' : ''}`,
    );
  });
}

for (const tage of [0, -1, 91]) {
  test(`T-101 R5: ${tage} Tage werden abgelehnt`, async ({ page }) => {
    await berechne(page, '2026-03-02' /* Mo */, tage);
    await expect(page.getByTestId('frist-fehler')).toHaveText(FEHLER);
    await expect(page.getByTestId('frist-ergebnis')).not.toContainText('Frist läuft ab');
  });
}

test('T-101 R5: nach einer Ablehnung rechnet eine gültige Eingabe ohne Fehlermeldung', async ({ page }) => {
  await berechne(page, '2026-03-02' /* Mo */, 91);
  await expect(page.getByTestId('frist-fehler')).toHaveText(FEHLER);
  await berechne(page, '2026-03-02' /* Mo */, 10);
  await expect(page.getByTestId('frist-ergebnis')).toHaveText('Frist läuft ab am 12.03.2026' /* Do */);
  await expect(page.getByTestId('frist-fehler')).not.toContainText(FEHLER);
});

test('T-101 R5: Ablehnung nach einem Ergebnis zeigt die Meldung', async ({ page }) => {
  await berechne(page, '2026-03-02' /* Mo */, 10);
  await expect(page.getByTestId('frist-ergebnis')).toHaveText('Frist läuft ab am 12.03.2026' /* Do */);
  await berechne(page, '2026-03-02' /* Mo */, 91);
  await expect(page.getByTestId('frist-fehler')).toHaveText(FEHLER);
  // Das Ticket regelt nicht, was mit dem alten Ergebnis geschieht: nur festhalten, nicht prüfen.
  console.log(`Altes Ergebnis nach Ablehnung: "${await page.getByTestId('frist-ergebnis').textContent()}"`);
});

for (const tage of [0, 91]) {
  test(`T-101 R5: Schnittstelle lehnt ${tage} Tage ab`, async ({ page }) => {
    const antwort = await page.request.post('/api/frist', { data: { zustellung: '2026-03-02' /* Mo */, tage } });
    expect(antwort.status()).toBe(422);
    expect(await antwort.json()).toEqual({ fehler: FEHLER });
  });
}

test('T-101 R2: Schnittstelle verschiebt Samstag auf Montag', async ({ page }) => {
  const antwort = await page.request.post('/api/frist', { data: { zustellung: '2026-03-02' /* Mo */, tage: 5 } });
  expect(antwort.ok()).toBeTruthy();
  const json = await antwort.json();
  expect(json.verschoben).toBe(true);
  // Das Datumsformat der Antwort ist nicht festgelegt.
  expect(json.ablauf).toMatch(/2026-03-09|09\.03\.2026/);
});
