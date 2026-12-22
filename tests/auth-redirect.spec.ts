import { expect, test } from '@playwright/test';

// Runs in the "signed-out" project: no saved session, so the visitor is not
// signed in.
test('a signed-out visitor who opens /notes is sent to the sign-in page', async ({ page }) => {
  const response = await page.goto('/notes');

  // Ends on the login page, with the login form showing.
  await expect(page).toHaveURL(/\/auth\/login$/);
  expect(response?.ok()).toBe(true);
  await expect(page.getByText('Login', { exact: true }).first()).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();

  // No part of the notes page was shown.
  await expect(page.getByRole('button', { name: 'New note' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Notes', level: 1 })).toHaveCount(0);
});
