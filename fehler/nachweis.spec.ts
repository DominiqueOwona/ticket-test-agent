/**
 * Nachweis, dass jeder eingebaute Fehler von aussen sichtbar ist: ein gezielter Test pro Fehler.
 * Ohne diesen Nachweis wäre «der Agent hat F07 übersehen» nicht von «F07 wirkt gar nicht» zu unterscheiden.
 * Diese Tests zählen nicht zur Leistung des Agenten.
 */
import { expect, test, type APIRequestContext } from '@playwright/test';

const frist = async (r: APIRequestContext, zustellung: string, tage: number) =>
  (await r.post('/api/frist', { data: { zustellung, tage } })).json();
const erfassen = (r: APIRequestContext, nummer: string, titel: string) =>
  r.post('/api/dossiers', { data: { nummer, titel } });
const status = (r: APIRequestContext, nummer: string, neu: string, grund = '') =>
  r.post(`/api/dossiers/${nummer}/status`, { data: { status: neu, grund } });
const suchen = async (r: APIRequestContext, suche: string, filter = '') =>
  (await r.get('/api/dossiers', { params: { suche, status: filter } })).json();

// Der erste Aufruf setzt das Cookie mit dem eigenen Datenbestand.
test.beforeEach(async ({ request }) => { await request.get('/'); });

test('F01', async ({ request }) => { expect((await frist(request, '2026-03-02', 10)).ablauf).toBe('2026-03-12'); });
test('F02', async ({ request }) => { expect((await frist(request, '2026-03-02', 6)).ablauf).toBe('2026-03-09'); });
test('F03', async ({ request }) => { expect((await frist(request, '2029-12-23', 10)).ablauf).toBe('2030-01-03'); });
test('F04', async ({ request }) => { expect((await frist(request, '2026-12-22', 10)).ablauf).toBe('2027-01-04'); });
test('F05', async ({ request }) => { expect((await frist(request, '2026-03-02', 90)).ablauf).toBe('2026-06-01'); });
test('F06', async ({ request }) => { expect((await erfassen(request, '2026-0011', 'Testdossier')).status()).toBe(422); });
test('F07', async ({ request }) => { expect((await erfassen(request, '2026-001', 'Testdossier')).status()).toBe(422); });
test('F08', async ({ request }) => { expect((await erfassen(request, '2026-010', ' a ')).status()).toBe(422); });
test('F09', async ({ request }) => { expect((await erfassen(request, '2026-010', 'x'.repeat(81))).status()).toBe(422); });
test('F10', async ({ request }) => {
  await erfassen(request, '2026-010', 'Testdossier');
  expect((await suchen(request, '')).dossiers[0].nummer).toBe('2026-010');
});
test('F11', async ({ request }) => {
  await erfassen(request, '2026-010', 'Testdossier');
  await suchen(request, '');
  expect((await suchen(request, '2026-010')).treffer).toBe(1);
});
test('F12', async ({ request }) => {
  expect((await status(request, '2026-001', 'Abgeschlossen', 'Ausreichend lang')).status()).toBe(422);
});
test('F13', async ({ request }) => {
  expect((await status(request, '2026-002', 'Abgeschlossen', '123456789')).status()).toBe(422);
});
test('F14', async ({ request }) => { expect((await status(request, '2026-003', 'In Arbeit')).status()).toBe(422); });
test('F15', async ({ request }) => {
  const d = await (await status(request, '2026-002', 'Abgeschlossen', 'Ausreichend lang')).json();
  expect(d.verlauf[0].grund).toBe('Ausreichend lang');
});
test('F16', async ({ request }) => {
  await status(request, '2026-001', 'Abgeschlossen', 'Ausreichend lang');
  expect((await (await request.get('/api/dossiers/2026-001')).json()).verlauf).toEqual([]);
});
test('F17', async ({ request }) => { expect((await suchen(request, 'überb')).treffer).toBe(1); });
test('F18', async ({ request }) => { expect((await suchen(request, 'miet', 'Offen')).dossiers).toEqual([]); });
test('F19', async ({ request }) => { expect((await suchen(request, 'miet')).treffer).toBe(2); });
test('F20', async ({ request }) => { expect((await suchen(request, ' miet ')).dossiers).toHaveLength(2); });

test('F21', async ({ request }) => { expect((await frist(request, '2026-12-22', 10)).ablauf).toBe('2027-01-04'); });
test('F22', async ({ request }) => { expect((await frist(request, '2025-12-22', 10)).verschoben).toBe(true); });
test('F23', async ({ request }) => { expect((await frist(request, '2026-03-07', 10)).ablauf).toBe('2026-03-17'); });
test('F24', async ({ request }) => {
  await erfassen(request, '2026-010', 'Testdossier');
  expect((await erfassen(request, '2026-010', 'Zweites Dossier')).status()).toBe(422);
});
test('F25', async ({ request }) => { expect((await erfassen(request, '2026-010', 'ä'.repeat(80))).status()).toBe(201); });
test('F26', async ({ request }) => {
  await erfassen(request, '2025-010', 'Testdossier');
  expect((await suchen(request, '')).dossiers[0].nummer).toBe('2025-010');
});
test('F27', async ({ page, baseURL }) => {
  await page.goto('/');
  await page.context().addCookies([{ name: 'rolle', value: 'Leitung', url: baseURL! }]);
  expect((await status(page.request, '2026-003', 'Offen')).status()).toBe(422);
});
test('F28', async ({ page, baseURL }) => {
  await page.goto('/');
  await page.context().addCookies([{ name: 'rolle', value: 'Leitung', url: baseURL! }]);
  await status(page.request, '2026-003', 'In Arbeit');
  expect((await status(page.request, '2026-003', 'Abgeschlossen', 'kurz')).status()).toBe(422);
});
test('F29', async ({ request }) => {
  await status(request, '2026-002', 'Abgeschlossen', 'Ausreichend lang');
  await status(request, '2026-002', 'Offen');
  expect((await (await request.get('/api/dossiers/2026-002')).json()).verlauf).toHaveLength(1);
});
test('F30', async ({ request }) => { expect((await suchen(request, '.')).treffer).toBe(0); });
test('F31', async ({ request }) => { expect((await suchen(request, '2026-00', 'Offen')).dossiers).toHaveLength(2); });
test('F32', async ({ request }) => {
  await suchen(request, '', 'Offen');
  await status(request, '2026-001', 'In Arbeit');
  expect((await suchen(request, '', 'Offen')).treffer).toBe(1);
});
