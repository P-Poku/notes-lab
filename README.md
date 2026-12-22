# Notes Lab

Notes Lab is a notes app built with Next.js and Supabase. You sign in, write
notes, group them into collections, label them with tags, and find them again
with search. Each user sees and changes only their own notes.

![The Notes Lab notes page, running locally](docs/screenshots/notes-page.png)

## Sprint 2 choices

- **App option:** I continued with the notes app from the mid-sprint project.
- **Optional task:** "Minimalist design". It was built on its own branch,
  `feature/minimalist-design`, and merged in pull request #8. It added a calm
  colour palette with light and dark themes, a shared top bar, a simple landing
  page, and removed the leftover starter template parts.

## Features

- Notes with a title and a body, in a collection or in none.
- A word count below the note body that updates while you type.
- Collections that you can create and rename.
- Tags on notes. The tag filter shows only notes that have **every** selected
  tag.
- Search over titles and bodies that updates while you type and respects the
  tag filter.
- Clear messages when a collection is empty, a search finds nothing, or no
  notes match the selected tags.

## Run it locally

You need Node.js and a Supabase project.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to a new file called `.env.local` and fill in the two
   Supabase values (`E2E_EMAIL` and `E2E_PASSWORD` are only for the tests; see
   [Testing](#testing)):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

   Find them in the Supabase dashboard: open your project and click
   **Connect** at the top of the page. It shows the Project URL and the
   publishable key. The publishable key is also under **Project Settings → API
   Keys**. Never use the secret (service role) key here. `.env.local` is not
   committed to git.

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open http://localhost:3000. Sign up first, then go to your notes.

The database tables and security rules are in `supabase/migrations`. To set up
a new Supabase project, apply them with `npx supabase db push --remote`.

## Testing

The end-to-end tests use Playwright (Chromium) and live in `tests/`.

1. Add a test account's sign-in details to `.env.local`. Use an account made
   only for testing, because the tests create and delete notes in it:

   ```bash
   E2E_EMAIL=your-test-account-email
   E2E_PASSWORD=your-test-account-password
   ```

2. Run the tests. Playwright starts the dev server itself, or reuses one that
   is already running on port 3000:

   ```bash
   npx playwright test
   ```

The tests delete the notes they create. The two tags they use,
`e2e-filter-alpha` and `e2e-filter-beta`, stay in the test account, because
the app cannot delete tags. Each run reuses them.

## Security

- **Supabase Auth** handles sign-up, sign-in and sessions. The app never stores
  passwords itself.
- **Server-side check:** before the notes page loads any data, the server asks
  the Supabase Auth server whether the session is valid (`requireUser()` in
  `lib/auth.ts`). Signed-out visitors are redirected to the sign-in page. The
  app does not rely on the browser alone.
- **Row Level Security** is on for `notes`, `collections`, `tags` and
  `note_tags`. Each note, collection and tag has a `user_id` that is set to the
  signed-in user automatically. The database policies only let a user read and
  change rows with their own `user_id`. A `note_tags` row belongs to the owner
  of its note. Signed-out visitors cannot read any of these tables.

## Local verification checklist

I tested the app locally with two test accounts and passed these checks:

- [x] Signed in with account 1 and landed on `/notes`.
- [x] Created a note, reloaded the page, and it was still there.
- [x] Edited a note's text, reloaded, and the change was still there.
- [x] Deleted a note, reloaded, and it was gone. A query in the Supabase SQL
      Editor confirmed the row was removed.
- [x] Signed out, opened `/notes` directly, and was redirected to
      `/auth/login`. `/protected` and `/authors` also redirected when signed
      out.
- [x] Signed in with account 2: it saw no notes, collections or tags from
      account 1, and could create its own note.
- [x] A query in the Supabase SQL Editor showed that each note's `user_id`
      matches its owner's user ID.
- [x] Sign out took me back to `/auth/login`.
