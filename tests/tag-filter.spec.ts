import { expect, test } from '@playwright/test';

import {
  addTag,
  createNote,
  deleteNote,
  uniqueTitle,
  waitUntilInteractive,
} from './helpers';

// Fixed tag names, so repeated runs reuse the same two tags instead of leaving
// a new pair behind each time (the app has no way to delete a tag).
const TAG_A = 'e2e-filter-alpha';
const TAG_B = 'e2e-filter-beta';

const noteIds: number[] = [];

test.afterEach(async ({ page }) => {
  while (noteIds.length > 0) await deleteNote(page, noteIds.pop()!);
});

test('a signed-in user can filter notes by tag, and several tags must all match', async ({ page }) => {
  const both = uniqueTitle('E2E tagged alpha+beta');
  const alphaOnly = uniqueTitle('E2E tagged alpha');
  const untagged = uniqueTitle('E2E untagged');

  // Each id is recorded as soon as the note exists, so cleanup can delete it
  // even if a later step fails.
  const track = (id: number) => noteIds.push(id);

  await createNote(page, both, '', track);
  await addTag(page, TAG_A);
  await addTag(page, TAG_B);

  await createNote(page, alphaOnly, '', track);
  await addTag(page, TAG_A);

  await createNote(page, untagged, '', track);

  await page.goto('/notes');
  const filter = page.getByRole('region', { name: 'Filter by tags' });
  const results = page.getByRole('navigation', { name: 'Matching notes' });
  // A chip's accessible name is the tag name and its note count ("e2e-filter-alpha 2").
  // Match that exactly, so a tag like "e2e-filter-alpha-old" never matches.
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const chip = (name: string) =>
    filter.getByRole('button', { name: new RegExp(`^${escape(name)} \\d+$`) });
  // The chips and Clear work through onClick handlers: click them only once
  // React has hydrated them, or the click is lost.
  const clickWhenReady = async (target: ReturnType<typeof chip>) => {
    await waitUntilInteractive(target);
    await target.click();
  };

  // One tag: both notes with alpha, not the untagged one.
  await clickWhenReady(chip(TAG_A));
  await expect(chip(TAG_A)).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/[?&]tags=\d+/);
  await expect(results.getByRole('link', { name: both })).toBeVisible();
  await expect(results.getByRole('link', { name: alphaOnly })).toBeVisible();
  await expect(results.getByRole('link', { name: untagged })).toHaveCount(0);

  // Two tags: only the note that has both (all selected tags, not any).
  await clickWhenReady(chip(TAG_B));
  await expect(chip(TAG_B)).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/[?&]tags=\d+(%2C|,)\d+/);
  await expect(results.getByRole('link', { name: both })).toBeVisible();
  await expect(results.getByRole('link', { name: alphaOnly })).toHaveCount(0);
  await expect(results.getByRole('link', { name: untagged })).toHaveCount(0);
  await expect(filter.getByText('Showing notes that have all 2 selected tags.')).toBeVisible();

  // The filter survives a reload, because it lives in the URL.
  await page.reload();
  await expect(chip(TAG_A)).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(TAG_B)).toHaveAttribute('aria-pressed', 'true');
  await expect(results.getByRole('link', { name: both })).toBeVisible();
  await expect(results.getByRole('link', { name: alphaOnly })).toHaveCount(0);

  // Clearing the filter shows the full list again (grouped, not "Matching notes").
  // After the reload the page hydrates again, so wait before clicking.
  await clickWhenReady(filter.getByRole('button', { name: 'Clear' }));
  await expect(results).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Collections and notes' })).toBeVisible();
});
