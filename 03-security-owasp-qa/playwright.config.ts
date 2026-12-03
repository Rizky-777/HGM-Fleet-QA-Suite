import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  workers: 1,
  reporter: [
    ['list'],
    ['json', { outputFile: 'artifacts/security-test-results.json' }],
  ],
  use: {
    baseURL: 'https://skripsi-rizkym.wasmer.app',
    headless: true,
    screenshot: 'on',
  },
});
