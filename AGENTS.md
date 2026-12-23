<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project notes

## What the app does

notes-lab is a Next.js app where each signed-in user keeps their own notes, collections and tags in a Supabase database, on the `/notes` page.

## How to run it

Commands:

- `npm install`: installs the dependencies. Run it once after cloning and
  after `package.json` changes.
- `npm run dev`: starts the development server at http://localhost:3000.
- `npm run build`: builds the app for production and type-checks it.
- `npm run lint`: checks the code with ESLint.

To use the app:

1. Run `npm run dev`.
2. Open http://localhost:3000/notes. Without a session you are sent to `/auth/login`; sign up at `/auth/sign-up` first.

## Testing

- `npx playwright test` runs the end-to-end tests in `tests/` (Chromium only).
  The `webServer` option in `playwright.config.ts` starts `npm run dev`, or
  reuses a dev server already running on port 3000.
- The signed-in tests need `E2E_EMAIL` and `E2E_PASSWORD` in `.env.local`, for
  an account used only for testing. `playwright.config.ts` loads them with
  `@next/env`. Never hard-code them, and never print them.
- `tests/auth.setup.ts` signs in once and saves the session in
  `playwright/.auth/` (gitignored). Signed-out tests run in the `signed-out`
  project, without that session.
- Keep the password out of test output. Playwright titles a `fill()` step
  `Fill "<value>"` in the HTML report, and a failure snapshot records text
  field values, so `tests/auth.setup.ts` sets the password with `evaluate()`
  and empties the field if sign-in fails. The `setup` project has tracing off,
  because a trace records every call's arguments.
- After a failed run, delete `test-results/` and `playwright-report/`, since
  they may still hold the password.
- The tests delete the notes they create. The tags `e2e-filter-alpha` and
  `e2e-filter-beta` stay in the test account, because the app cannot delete
  tags; each run reuses them.
- All e2e tests share one test account, so they must run with one worker
  (`workers: 1` in `playwright.config.ts`). Running them in parallel lets one
  test's notes and tags show up in another's. Do not raise the worker count.

## Stack

- Next.js with the App Router, written in TypeScript.
- Tailwind CSS for styling.
- Supabase as the database, used through the supabase-js client.

## Rules for the agent

- Every database change (tables, columns, policies, seed data) must be a migration in `supabase/migrations`. Never change the database in the dashboard.
- Update docs/supabase-schema.md in the same PR as any migration.
- Only write migration files. The user applies them with `npx supabase db push --remote`. Supabase CLI v3 needs `--remote` to reach the online project; without it, the command targets a local database.
- Use the Supabase CLI for all database work. Do not use the Supabase MCP server.
- Never disable RLS (row level security). If access is blocked, add a policy through a migration.
- New tables that hold user data need a `user_id` column (default `auth.uid()`), RLS policies for the `authenticated` role that compare `(select auth.uid())` with `user_id`, and explicit grants to `authenticated` (new tables are not exposed to the Data API automatically). No grants to `anon`.
- On Windows PowerShell, do not use `>` to write files, because it saves them as UTF-16. Use `Set-Content -Encoding ascii`, or write the file directly.
- Install agent skills with `--agent claude-code` so they land in `.claude/skills`.

## Supabase connection

- The URL and publishable key come from `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Never commit
  `.env.local`.
- Use the existing clients in `lib/supabase/` (`server.ts` for server code,
  `client.ts` for browser code). Do not create new Supabase clients.
- Never use the secret (service role) key in browser code. Only the
  publishable key goes in `NEXT_PUBLIC_` variables.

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
  with `Set-Content -Encoding ascii`.
- `notes.updated_at` is set by a database trigger. Do not set it in app code.

## Authentication rules

- Use Supabase Auth for all sign-in and session handling. Never build custom
  auth or store passwords anywhere.
- Signed-in-only pages and their Server Actions call `requireUser()` from
  `lib/auth.ts` before they load or touch data. It verifies the session with
  the Supabase Auth server (`getUser()`) and redirects to the sign-in page
  (`/auth/login`) if the user is not signed in. Do not rely on the
  browser-side session alone.
- The template's proxy (`lib/supabase/proxy.ts`) sends visitors who are not
  logged in to `/auth/login`. Only `/` and the `/auth` pages are open without
  login. Do not add exceptions for signed-in-only pages.
- After sign-out, redirect to the sign-in page.
- Each user only sees and changes their own collections, notes, tags and
  note_tags.
- Never store notes, collections or tags in localStorage, sessionStorage or
  cookies. They live only in the Supabase database. The light/dark theme
  setting is not user data and may stay in localStorage.

## Security headers

- `next.config.ts` sends `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: strict-origin-when-cross-origin` on every route.
- The Content-Security-Policy is enforced (`Content-Security-Policy`). A
  preview ran with no violations from the app itself (sign-in, notes, search,
  tags, theme toggle).
- Do not add the Vercel Toolbar's domains (`vercel.live`, `pusher.com`,
  `vercel.com`). The toolbar only appears on previews for team members, so
  its CSP errors in the console there are expected. Production stays strict.
- `connect-src` allows the origin of `NEXT_PUBLIC_SUPABASE_URL` (https and
  wss). The variable must be set at build time, or Supabase calls are
  blocked.
- When a change adds a new external origin (script, font, image, API), add it
  to the matching directive in `next.config.ts`, or the browser blocks it.

## Feature rules

- Tag filter: shows only notes that have every one of the selected tags, not
  notes that have any of them.
- Search: covers the title and the body, updates while the user types, and
  respects the active tag filter.
- Word count: shown below the note body and updates while the user types,
  before saving. Words are separated by any whitespace; an empty body shows
  "0 words" and one word shows "1 word". Covered by
  `tests/word-count.spec.ts`.
- Empty states: show a clear message for each of these cases:
  - the collection has no notes,
  - the search finds no results,
  - no notes match the selected tags.

## Workflow

- One feature branch per feature.
- Small commits with clear messages.
- Open a pull request into `main` for each feature.
- Review the diff before merging.
- Before merging any pull request, run the pre-merge-check skill and fix what it finds.

## Deploying

- Automatic Git deployments are off (`"git": { "deploymentEnabled": false }`
  in `vercel.json`). Pushing a branch does not deploy it.
- Preview: run `vercel` from a feature branch.
- Production: run `vercel --prod` only from an up-to-date `main`, and only
  after the security scan.
- Afterwards, verify the security headers with `curl -sI <url>`, and check the
  live URL in an incognito window.

## Git remotes

- Only push to the remote "origin". Never push to the remotes "turing" or "turing2" unless I explicitly ask.

## Docs

When using a supabase-js feature for the first time:

1. Search the official Supabase docs for it.
2. Paste the example from the docs as it is.
3. Cite the source: put its URL on the first line, as `Source: <url>`.
4. Save the reference as a file in `docs/`.

See `docs/supabase-js-select.md` for an example.

## Gotchas

- A query that returns no rows and no error usually means RLS has no policy that matches. Add a policy through a migration; never disable RLS or use the secret key.
- Agent skills installed without `--agent claude-code` land only in `.agents`, where Claude Code does not find them.
- In PowerShell 5.1, `git commit -m` splits a message that contains double quotes, and git reads the pieces as file paths. Write the message to a temporary file and use `git commit -F <file>`.
- `npx supabase migration new <name>` hangs in the agent's shell after it creates the file. Stop the command once the file exists, then fill it in.
- Previews are behind Vercel Authentication, so a plain `curl -sI` on a preview URL only shows a 302 to Vercel's login, not the app's headers. `vercel curl` gets past it by adding a Protection Bypass for Automation secret to the project, and that secret stays until it is revoked. Revoke it right after checking (`vercel project protection disable --protection-bypass --protection-bypass-secret <secret>`), never print the secret, and confirm with a plain `curl -sI` that the preview redirects to the login again.
