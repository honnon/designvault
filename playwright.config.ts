import { defineConfig } from '@playwright/test';
import path from 'node:path';

export default defineConfig({
  testDir: './e2e',
  outputDir: path.join(process.cwd(), `.playwright-results-${process.pid}`),
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:3100',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node scripts/playwright-server.mjs',
    url: process.env.BASE_URL ?? 'http://127.0.0.1:3100',
    reuseExistingServer: false,
    env: {
      ...process.env,
      DESIGNVAULT_PLAYWRIGHT_MODE: process.env.DESIGNVAULT_PLAYWRIGHT_MODE ?? 'true',
      NEXT_PUBLIC_ENABLE_DEVELOPMENT_MOCK_AUTH: 'true',
      NEXT_PUBLIC_ENABLE_LOCAL_JSON_AUTH: 'true',
      DESIGNVAULT_PASSWORD_SALT: process.env.DESIGNVAULT_PASSWORD_SALT ?? 'qa-browser-salt-2026',
      DESIGNVAULT_ADMIN_PASSWORD: process.env.DESIGNVAULT_ADMIN_PASSWORD ?? 'AdminPass123!',
    },
  },
});
