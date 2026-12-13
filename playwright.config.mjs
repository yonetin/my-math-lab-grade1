import { defineConfig } from '@playwright/test';

const local = 'http://127.0.0.1:4175/';
const target = process.env.MATH_LAB_URL;

export default defineConfig({
  testDir: './test/e2e',
  timeout: 20_000,
  use: {
    baseURL: target || local,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  webServer: target ? undefined : {
    command: 'node tools/serve.mjs',
    env: { PORT: '4175' },
    url: local,
    reuseExistingServer: false,
  },
});
