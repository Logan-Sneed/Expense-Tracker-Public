import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'docs/qa/e2e-results.json' }], ['junit', { outputFile: 'docs/qa/e2e-results.xml' }]],
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:4321', timezoneId: 'America/Guatemala', locale: 'en-US', channel: process.env.CI ? undefined : 'chrome', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: 'npm run start -- --hostname 127.0.0.1 --port 4321', url: 'http://127.0.0.1:4321', reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
