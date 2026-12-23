import { defineConfig, devices } from '@playwright/test';
import { loadEnvConfig } from '@next/env';

/**
 * Load .env.local (and the other .env files) the same way Next.js does, so the
 * tests can read E2E_EMAIL and E2E_PASSWORD. Never hard-code them.
 */
loadEnvConfig(process.cwd());

const baseURL = 'http://localhost:3000';

/** The signed-in session, saved by tests/auth.setup.ts. Gitignored. */
export const STORAGE_STATE = 'playwright/.auth/user.json';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* All tests share one test account, so they run one at a time (see AGENTS.md). */
  fullyParallel: false,
  workers: 1,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? 'html' : [['list'], ['html', { open: 'never' }]],
  /* The dev server compiles each route on first visit, which can be slow. */
  timeout: 60_000,
  expect: { timeout: 15_000 },
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  projects: [
    // Signs in once with E2E_EMAIL / E2E_PASSWORD and saves the session.
    // No trace here: a trace records every call's arguments, the password too.
    { name: 'setup', testMatch: /auth\.setup\.ts/, use: { trace: 'off' } },
    // Tests for visitors without a session: no sign-in needed.
    {
      name: 'signed-out',
      testMatch: /auth-redirect\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    // Tests for a signed-in user: start with the saved session.
    {
      name: 'chromium',
      testIgnore: /auth-redirect\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
    },
  ],

  /* Playwright starts the dev server itself (or reuses one already running locally). */
  webServer: {
    command: 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
