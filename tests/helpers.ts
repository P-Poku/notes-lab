import { expect, type Locator, type Page } from '@playwright/test';

/** A title no other test run uses, so tests never match each other's notes. */
export function uniqueTitle(prefix: string): string {
  return `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Waits until React has hydrated this element, so its event handlers are
 * attached. The server-rendered HTML is visible earlier, and a click or typing
 * that lands before hydration is lost (or submits the form without its
 * handler). React marks a hydrated element with a "__reactProps$..." key.
 */
export async function waitUntilInteractive(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect
    .poll(
      () =>
        locator.evaluate((element) =>
          Object.keys(element).some((key) => key.startsWith('__reactProps$')),
        ),
      { message: 'element was never hydrated by React' },
    )
    .toBe(true);
}

/**
 * Clicks "New note", gives the note a title (and body) and saves it.
 * Returns the new note's id, read from the ?note= query string.
 *
 * onCreated receives the id as soon as the note exists, before the rest of
 * this helper can fail, so the caller's cleanup can always delete it.
 */
export async function createNote(
  page: Page,
  title: string,
  body = '',
  onCreated: (id: number) => void = () => {},
): Promise<number> {
  await page.goto('/notes');
  await page.getByRole('button', { name: 'New note' }).click();
  await page.waitForURL(/\/notes\?note=\d+/);
  const id = Number(new URL(page.url()).searchParams.get('note'));
  expect(Number.isInteger(id) && id > 0).toBe(true);
  onCreated(id);

  await waitUntilInteractive(page.getByLabel('Title'));
  await page.getByLabel('Title').fill(title);
  if (body) await page.getByLabel('Body').fill(body);
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  // Saved: the status reads "Last updated" (not "Saving..." or "Unsaved
  // changes"), and with nothing left to save the Save button is disabled again.
  await expect(page.getByText(/^Last updated /)).toBeVisible();
  await expect(page.getByText('Unsaved changes')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await expect(
    page.getByRole('navigation').getByRole('link', { name: title }),
  ).toBeVisible();
  return id;
}

/** Adds a tag to the open note and waits until it is saved. */
export async function addTag(page: Page, name: string): Promise<void> {
  // The tag form saves in its onSubmit handler, so it must be hydrated first.
  await waitUntilInteractive(page.getByLabel('Add a tag'));
  await page.getByLabel('Add a tag').fill(name);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  // An optimistic tag's remove button stays disabled until the server saves it.
  await expect(
    page.getByRole('button', { name: `Remove tag ${name}`, exact: true }),
  ).toBeEnabled();
}

/** Deletes a note through the app's Delete button. Does nothing if it is already gone. */
export async function deleteNote(page: Page, id: number): Promise<void> {
  await page.goto(`/notes?note=${id}`);
  const deleteButton = page.getByRole('button', { name: 'Delete', exact: true });
  // The page streams in: wait until it shows either the note or "Note not found".
  await expect(deleteButton.or(page.getByText('Note not found'))).toBeVisible();
  if (!(await deleteButton.isVisible())) return;

  // The confirm dialog comes from the form's onSubmit handler.
  await waitUntilInteractive(deleteButton);
  page.once('dialog', (dialog) => dialog.accept());
  await deleteButton.click();
  await page.waitForURL((url) => url.pathname === '/notes' && !url.searchParams.has('note'));
}
