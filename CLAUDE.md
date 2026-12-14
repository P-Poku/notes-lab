@AGENTS.md

# Project rules

## Stack

- Next.js with the App Router, written in TypeScript.
- Tailwind CSS for styling.
- Supabase as the database, used through the supabase-js client.
- Do not use the Supabase MCP server. Use the Supabase CLI for database work.

## Supabase connection

- The URL and publishable key come from `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
- Use the existing clients in `lib/supabase/` (`server.ts` for server code,
  `client.ts` for browser code). Do not create new Supabase clients.
- Never use the secret (service role) key in browser code.
- Never commit `.env.local`.

## Data access

- Every read and write goes through one helper module: `lib/db.ts`.
- Components and pages never call `supabase.from()` directly. They call
  functions from `lib/db.ts`.

## Tables

There are four tables in the `public` schema:

- `collections`: a named group of notes. Columns: `id`, `created_at`, `name`,
  `user_id`.
- `notes`: a single note. Columns: `id`, `title` (required, 1 to 500
  characters), `body` (optional), `created_at`, `updated_at`, `collection_id`
  (optional), `user_id`.
- `tags`: a label for notes. Columns: `id`, `created_at`, `name` (unique per
  user), `user_id`.
- `note_tags`: links notes and tags. Columns: `note_id`, `tag_id`,
  `created_at`. Each pair of note and tag appears only once.

How they relate:

- Every collection, note and tag belongs to one user (`user_id`, which
  references `auth.users`). `user_id` defaults to `auth.uid()`, so the app
  does not send it. Deleting a user deletes their rows. A `note_tags` row
  belongs to the owner of its note.

- A note can belong to one collection, or to none.
- A collection can hold many notes. Deleting a collection keeps its notes and
  clears their `collection_id`.
- A note can have many tags, and a tag can be on many notes. They are linked
  through `note_tags`. Deleting a note or a tag removes its `note_tags` rows.

Conventions:

- Use the generated types in `lib/supabase/database.types.ts`.
- Regenerate the types after every schema change:
  `npx supabase gen types --lang typescript --schema public --remote`, saved
  with `Set-Content -Encoding ascii` (never with `>`).
- `notes.updated_at` is set by a database trigger. Do not set it in app code.

## Authentication rules

- Use Supabase Auth for all sign-in and session handling. Never build custom
  auth or store passwords anywhere.
- Every signed-in-only page must verify the user's session with the Supabase
  Auth server before it loads, and redirect to the sign-in page if the user is
  not signed in. Do not rely on the browser-side session alone.
- After sign-out, redirect to the sign-in page.
- Each user only sees and changes their own collections, notes, tags and
  note_tags.

## Feature rules

- Tag filter: shows only notes that have every one of the selected tags, not
  notes that have any of them.
- Search: covers the title and the body, updates while the user types, and
  respects the active tag filter.
- Empty states: show a clear message for each of these cases:
  - the collection has no notes,
  - the search finds no results,
  - no notes match the selected tags.

## Workflow

- One feature branch per feature.
- Small commits with clear messages.
- Open a pull request into `main` for each feature.
- Review the diff before merging.

## Git remotes

- Only push to the remote "origin". Never push to the remotes "turing" or "turing2" unless I explicitly ask.

## Docs

When using a supabase-js feature for the first time:

1. Search the official Supabase docs for it.
2. Paste the example from the docs as it is.
3. Cite the source: put its URL on the first line, as `Source: <url>`.
4. Save the reference as a file in `docs/`.

See `docs/supabase-js-select.md` for an example.
