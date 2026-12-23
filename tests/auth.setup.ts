import { expect, test as setup } from '@playwright/test';

import { STORAGE_STATE } from '../playwright.config';
import { waitUntilInteractive } from './helpers';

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
  const passwordField = page.getByLabel('Password');
  const loginButton = page.getByRole('button', { name: 'Login' });

  try {
    // The form signs in from its onSubmit handler: a click that lands before
    // React has hydrated it is lost.
    await waitUntilInteractive(loginButton);
    await page.getByLabel('Email').fill(email);
    // Not fill(): Playwright titles that step 'Fill "<value>"', which would
    // put the password in the HTML report. An evaluate step is titled only
    // "Evaluate". The native setter plus an input event is what React's
    // onChange listens for on this controlled input.
    await passwordField.evaluate((input: HTMLInputElement, value: string) => {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      setValue?.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, password);
    await loginButton.click();

    // Shorter than the 60 s test timeout, so the catch below still has time
    // to run when sign-in fails.
    await page.waitForURL('**/notes', { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Notes', level: 1 })).toBeVisible();
  } catch (error) {
    // On failure Playwright saves a snapshot of the page, including the
    // values of its text fields. Empty the password field first, so the
    // password never ends up in test-results/ or the HTML report.
    if (await passwordField.isVisible().catch(() => false)) {
      await passwordField.fill('').catch(() => {});
    }
    throw error;
  }

  await page.context().storageState({ path: STORAGE_STATE });
});
