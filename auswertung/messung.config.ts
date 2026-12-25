/**
 * Ein einziger Playwright-Lauf misst alles: Pro eingebautem Fehler startet eine eigene App,
 * und ein eigenes Playwright-Projekt führt dieselben Tests dagegen aus.
 */
import { defineConfig, devices } from '@playwright/test';
import { KATALOG } from '../fehler/katalog.ts';

const varianten = ['', ...KATALOG.map((f) => f.id)];
const port = (i: number): number => 4200 + i;

export default defineConfig({
  testDir: process.env.TESTORDNER ?? '../tests/agent',
  outputDir: '../test-results/messung',
  // Bewusst kein fullyParallel: Sonst startet jede Variante mehrere Prozesse, und das Starten dauert länger als die Tests.
  workers: process.env.CI ? '100%' : '75%',
  retries: 0,
  timeout: 15_000,
  expect: { timeout: 2_000 },
  reporter: 'json',
  projects: varianten.map((id, i) => ({
    name: id || 'ohne',
    // Ohne Fehler dreimal: Wacklige Tests würden sonst als «gefunden» durchgehen.
    repeatEach: id ? 1 : 3,
    use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${port(i)}` },
  })),
  webServer: {
    command: 'node auswertung/varianten.ts',
    cwd: '..',
    url: 'http://127.0.0.1:4199',
    reuseExistingServer: false,
  },
});
