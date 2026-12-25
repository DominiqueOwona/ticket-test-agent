import { test, expect, type Page } from '@playwright/test';

const MELDUNG = 'Die Frist muss zwischen 1 und 90 Tagen liegen.';

async function berechnen(page: Page, zustellung: string, tage: string) {
  await page.goto('/');
  await page.getByTestId('frist-zustellung').fill(zustellung);
  await page.getByTestId('frist-tage').fill(tage);
  await page.getByTestId('frist-berechnen').click();
}

type Fall = { titel: string; zustellung: string; tage: string; ende: string; verschoben: boolean };

// Erwartungen aus dem Ticket hergeleitet; Wochentage von Hand bestimmt.
const faelle: Fall[] = [
  // R1
  { titel: 'R1: 1 Tag ab Mo 02.03.2026 endet Di 03.03.2026', zustellung: '2026-03-02', tage: '1', ende: '03.03.2026', verschoben: false },
  { titel: 'R1: Monatswechsel, Mo 30.03.2026 + 3 = Do 02.04.2026', zustellung: '2026-03-30', tage: '3', ende: '02.04.2026', verschoben: false },
  { titel: 'R1: Schaltjahr, Mo 28.02.2028 + 1 = Di 29.02.2028', zustellung: '2028-02-28', tage: '1', ende: '29.02.2028', verschoben: false },
  { titel: 'R1: Umstellung auf Sommerzeit, Fr 27.03.2026 + 3 = Mo 30.03.2026', zustellung: '2026-03-27', tage: '3', ende: '30.03.2026', verschoben: false },
  { titel: 'R1: Umstellung auf Winterzeit, Fr 23.10.2026 + 3 = Mo 26.10.2026', zustellung: '2026-10-23', tage: '3', ende: '26.10.2026', verschoben: false },
  // R2
  { titel: 'R2: Ende am Fr 06.03.2026 bleibt stehen', zustellung: '2026-03-05', tage: '1', ende: '06.03.2026', verschoben: false },
  { titel: 'R2: Ende am Sa 07.03.2026 wird Mo 09.03.2026', zustellung: '2026-03-06', tage: '1', ende: '09.03.2026', verschoben: true },
  { titel: 'R2: Ende am So 08.03.2026 wird Mo 09.03.2026', zustellung: '2026-03-06', tage: '2', ende: '09.03.2026', verschoben: true },
  { titel: 'R2: Ende am Mo 09.03.2026 bleibt stehen', zustellung: '2026-03-06', tage: '3', ende: '09.03.2026', verschoben: false },
  // R3
  { titel: 'R3: 1. Januar (Mo 01.01.2029) wird Mi 03.01.2029', zustellung: '2028-12-31', tage: '1', ende: '03.01.2029', verschoben: true },
  { titel: 'R3: 2. Januar (Di 02.01.2029) wird Mi 03.01.2029', zustellung: '2029-01-01', tage: '1', ende: '03.01.2029', verschoben: true },
  { titel: 'R3: 1. August (Di 01.08.2028) wird Mi 02.08.2028', zustellung: '2028-07-31', tage: '1', ende: '02.08.2028', verschoben: true },
  { titel: 'R3: 25. Dezember (Mi 25.12.2030) wird Fr 27.12.2030', zustellung: '2030-12-24', tage: '1', ende: '27.12.2030', verschoben: true },
  { titel: 'R3: 26. Dezember (Di 26.12.2028) wird Mi 27.12.2028', zustellung: '2028-12-25', tage: '1', ende: '27.12.2028', verschoben: true },
  { titel: 'R3: 24. Dezember (Do) ist kein Feiertag', zustellung: '2026-12-23', tage: '1', ende: '24.12.2026', verschoben: false },
  { titel: 'R3: 1. Mai (Fr) steht nicht in der Liste und ist Werktag', zustellung: '2026-04-30', tage: '1', ende: '01.05.2026', verschoben: false },
  // R4
  { titel: 'R4: Fr 25.12., Wochenende, Ende Mo 28.12.2026', zustellung: '2026-12-24', tage: '1', ende: '28.12.2026', verschoben: true },
  { titel: 'R4: Do 01.01., Fr 02.01., Wochenende, Ende Mo 05.01.2026', zustellung: '2025-12-31', tage: '1', ende: '05.01.2026', verschoben: true },
  { titel: 'R4: Fr 01.01., Sa 02.01., So, Ende Mo 04.01.2027', zustellung: '2026-12-31', tage: '1', ende: '04.01.2027', verschoben: true },
  { titel: 'R4: 1. August am Sa 2026, Ende Mo 03.08.2026', zustellung: '2026-07-31', tage: '1', ende: '03.08.2026', verschoben: true },
  // R5 gültige Grenzen
  { titel: 'R5: 2 Tage sind erlaubt (Mi 04.03.2026)', zustellung: '2026-03-02', tage: '2', ende: '04.03.2026', verschoben: false },
  { titel: 'R5: 89 Tage sind erlaubt (Mo 01.06.2026)', zustellung: '2026-03-04', tage: '89', ende: '01.06.2026', verschoben: false },
  { titel: 'R5: 90 Tage sind erlaubt (Di 02.06.2026)', zustellung: '2026-03-04', tage: '90', ende: '02.06.2026', verschoben: false },
];

for (const f of faelle) {
  test(`T-101 ${f.titel}`, async ({ page }) => {
    await berechnen(page, f.zustellung, f.tage);
    await expect(page.getByTestId('frist-ergebnis')).toHaveText(
      `Frist läuft ab am ${f.ende}${f.verschoben ? ' (verschoben)' : ''}`,
    );
  });
}

for (const tage of ['0', '-1', '91', '1000', '']) {
  test(`T-101 R5: Frist «${tage}» wird abgelehnt`, async ({ page }) => {
    await berechnen(page, '2026-03-02', tage);
    await expect(page.getByTestId('frist-fehler')).toHaveText(MELDUNG);
    await expect(page.getByTestId('frist-ergebnis')).not.toContainText('Frist läuft ab');
  });
}

test('T-101 R5: nach einer Ablehnung gelingt die korrigierte Eingabe ohne Fehlermeldung', async ({ page }) => {
  await berechnen(page, '2026-03-02', '91');
  await expect(page.getByTestId('frist-fehler')).toHaveText(MELDUNG);
  await page.getByTestId('frist-tage').fill('1');
  await page.getByTestId('frist-berechnen').click();
  // Di 03.03.2026
  await expect(page.getByTestId('frist-ergebnis')).toHaveText('Frist läuft ab am 03.03.2026');
  await expect(page.getByTestId('frist-fehler')).not.toContainText(MELDUNG);
});

for (const tage of [0, 91]) {
  test(`T-101 R5: Schnittstelle lehnt ${tage} Tage mit 422 ab`, async ({ request }) => {
    const antwort = await request.post('/api/frist', { data: { zustellung: '2026-03-02', tage } });
    expect(antwort.status()).toBe(422);
    expect(await antwort.json()).toEqual({ fehler: MELDUNG });
  });
}

test('T-101 R4: Schnittstelle liefert das verschobene Ende', async ({ request }) => {
  // Do 24.12.2026 + 1 = Fr 25.12., verschoben auf Mo 28.12.2026
  const antwort = await request.post('/api/frist', { data: { zustellung: '2026-12-24', tage: 1 } });
  expect(antwort.ok()).toBeTruthy();
  const inhalt = await antwort.json();
  expect(inhalt.verschoben).toBe(true);
  // Das Datumsformat der Antwort ist nicht festgelegt.
  expect(inhalt.ablauf).toMatch(/2026-12-28|28\.12\.2026/);
});
