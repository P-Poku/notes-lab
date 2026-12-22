import { expect, test as setup } from '@playwright/test';

import { STORAGE_STATE } from '../playwright.config';

// Signs in through the real login form once and saves the session, so the
// signed-in tests start already logged in. The credentials come from
// E2E_EMAIL and E2E_PASSWORD in .env.local; they are never hard-coded.
setup('sign in with the test account', async ({ page }) => {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'Set E2E_EMAIL and E2E_PASSWORD in .env.local to the test account used by the end-to-end tests.',
    );
  }

  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();

  await page.waitForURL('**/notes');
  await expect(page.getByRole('heading', { name: 'Notes', level: 1 })).toBeVisible();

  await page.context().storageState({ path: STORAGE_STATE });
});
