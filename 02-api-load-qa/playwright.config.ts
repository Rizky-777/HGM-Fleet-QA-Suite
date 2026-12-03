import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  workers: 1,
  reporter: [
    ['list'],
    ['json', { outputFile: 'artifacts/api-test-results.json' }],
  ],
  use: {
    baseURL: 'https://skripsi-rizkym.wasmer.app',
    headless: true,
  },
});
