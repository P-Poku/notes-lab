import { expect, test } from '@playwright/test';

import { createNote, deleteNote, uniqueTitle } from './helpers';

let noteId: number | undefined;

// Delete the note even when the test fails, so runs leave no notes behind.
test.afterEach(async ({ page }) => {
  if (noteId !== undefined) await deleteNote(page, noteId);
  noteId = undefined;
});

test('a signed-in user can create a note that is still there after a reload', async ({ page }) => {
  const title = uniqueTitle('E2E persisted note');
  const body = 'Written by the Playwright test.\nSecond line.';

  const id = await createNote(page, title, body, (created) => {
    noteId = created;
  });

  await page.reload();

  // The editor shows the saved title and body, loaded again from the database.
  await expect(page.getByLabel('Title')).toHaveValue(title);
  await expect(page.getByLabel('Body')).toHaveValue(body);
  await expect(page.getByText('Unsaved changes')).toBeHidden();
  // The sidebar lists it too.
  await expect(
    page.getByRole('navigation').getByRole('link', { name: title }),
  ).toBeVisible();

  // Deleting it works and it is gone after another reload.
  await deleteNote(page, id);
  noteId = undefined;
  await page.reload();
  // Wait until the sidebar has loaded, so "no link" means the note is gone,
  // not that the list has not rendered yet.
  const sidebar = page.getByRole('navigation', { name: 'Collections and notes' });
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByRole('button', { name: 'New collection' })).toBeVisible();
  await expect(page.getByRole('link', { name: title })).toHaveCount(0);
});
