import { defineConfig, devices } from '@playwright/test';

// BASIS_URL gesetzt: Die App läuft schon (so arbeitet der Agent). Sonst startet Playwright sie selbst.
const port = process.env.PORT ?? '4173';
const basisUrl = process.env.BASIS_URL || `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: process.env.TESTORDNER ?? './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,                       // Ein wackliger Test soll auffallen, nicht verschwinden.
  timeout: 15_000,
  expect: { timeout: 2_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL: basisUrl, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.BASIS_URL
    ? undefined
    : { command: 'node app/server.ts', url: basisUrl, reuseExistingServer: false, env: { PORT: port, FEHLER: process.env.FEHLER ?? '' } },
});
