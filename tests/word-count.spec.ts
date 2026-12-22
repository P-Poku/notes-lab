import { expect, test } from '@playwright/test';

import { createNote, deleteNote, uniqueTitle } from './helpers';

let noteId: number | undefined;

// Delete the note even when the test fails, so runs leave no notes behind.
test.afterEach(async ({ page }) => {
  if (noteId !== undefined) await deleteNote(page, noteId);
  noteId = undefined;
});

test('the editor shows a word count below the body that updates while typing', async ({ page }) => {
  await createNote(page, uniqueTitle('E2E word count'), '', (id) => {
    noteId = id;
  });

  // Setup worked: the saved note is open with an empty body.
  const body = page.getByLabel('Body');
  await expect(body).toBeVisible();
  await expect(body).toHaveValue('');

  const count = (text: string) => page.getByText(text, { exact: true });

  // An empty body counts zero words.
  await expect(count('0 words')).toBeVisible();

  // The count sits below the body field.
  const bodyBox = await body.boundingBox();
  const countBox = await count('0 words').boundingBox();
  expect(bodyBox).not.toBeNull();
  expect(countBox).not.toBeNull();
  expect(countBox!.y).toBeGreaterThanOrEqual(bodyBox!.y + bodyBox!.height);

  // It updates while typing, without saving.
  await body.click();
  await body.pressSequentially('one');
  // A single word is singular.
  await expect(count('1 word')).toBeVisible();
  await body.pressSequentially(' two');
  await expect(count('2 words')).toBeVisible();
  await body.pressSequentially(' three');
  await expect(body).toHaveValue('one two three');
  await expect(count('3 words')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();

  // Words are separated by any whitespace: repeated spaces and line breaks
  // do not add words, and leading or trailing spaces are not words.
  await body.fill('');
  await body.pressSequentially('  alpha\nbeta  ');
  await expect(count('2 words')).toBeVisible();

  // Clearing the body goes back to zero.
  await body.fill('');
  await expect(count('0 words')).toBeVisible();
});
