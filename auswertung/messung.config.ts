/** Konfiguration für einen einzelnen Messlauf. Die Werte setzt auswertung/playwright.ts. */
import { defineConfig, devices } from '@playwright/test';

const port = process.env.PORT;
export default defineConfig({
  testDir: process.env.TESTORDNER ?? '../tests/agent',
  outputDir: `../test-results/messung-${port}`,
  fullyParallel: true,
  retries: 0,
  timeout: 15_000,
  expect: { timeout: 2_000 },
  reporter: 'json',
  use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: 'node app/server.ts',
    cwd: '..',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
