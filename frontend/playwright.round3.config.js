import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/round3-reliability.spec.js',
  timeout: 30000,
  workers: 1,
  use: {
    baseURL: process.env.CIVICPULSE_PLAYWRIGHT_URL
      || 'http://localhost:5173',
    channel: 'chrome',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});