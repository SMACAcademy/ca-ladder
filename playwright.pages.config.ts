import { defineConfig, devices } from '@playwright/test';

/**
 * The GitHub Pages run: the export built with NEXT_PUBLIC_BASE_PATH (and test mode, for the seeding bridge), served
 * under that sub-path as Pages serves a project site, with nothing at the domain's root. It checks that every
 * file the app, the worker and the manifest ask for is found under the base path (`npm run test:e2e:pages`).
 */
export const PAGES_BASE = '/ca-foundation-ladder';
const PORT = Number(process.env.E2E_PAGES_PORT) || 4392;
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests/e2e-pages',
  fullyParallel: true,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report-pages' }]] : 'list',
  use: {
    // Relative paths in the tests resolve under the base path; a leading "/" would leave it.
    baseURL: `${ORIGIN}${PAGES_BASE}/`,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
  ],
  webServer: {
    command: `node scripts/static-server.mjs out ${PORT} ${PAGES_BASE}`,
    url: `${ORIGIN}${PAGES_BASE}/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
