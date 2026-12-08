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

1. Run `npm run dev`.
2. Open http://localhost:3000/notes. Without a session you are sent to `/auth/login`; sign up at `/auth/sign-up` first.

The Supabase keys live in `.env.local`. That file is never committed.

## Rules for the agent

- Every database change (tables, columns, policies, seed data) must be a migration in `supabase/migrations`. Never change the database in the dashboard.
- Only write migration files. The user applies them with `npx supabase db push --remote`. Supabase CLI v3 needs `--remote` to reach the online project; without it, the command targets a local database.
- Use the Supabase CLI, not MCP.
- Never disable RLS (row level security). If access is blocked, add a policy through a migration.
- Never use the secret (service role) key in browser code. Only the publishable key goes in `NEXT_PUBLIC_` variables.
- On Windows PowerShell, do not use `>` to write files, because it saves them as UTF-16. Use `Set-Content -Encoding ascii`, or write the file directly.
- Install agent skills with `--agent claude-code` so they land in `.claude/skills`.
- The template's proxy (`lib/supabase/proxy.ts`) sends visitors who are not logged in to `/auth/login`. Only `/` and the `/auth` pages are open without login. Do not add exceptions for signed-in-only pages.
- Signed-in-only pages and their Server Actions call `requireUser()` from `lib/auth.ts` before touching data. It checks the session with the Supabase Auth server (`getUser()`).
- New tables that hold user data need a `user_id` column (default `auth.uid()`), RLS policies for the `authenticated` role that compare `(select auth.uid())` with `user_id`, and explicit grants to `authenticated` (new tables are not exposed to the Data API automatically). No grants to `anon`.

## Decisions and lessons so far

- Authentication lesson: migration `20261208002737_add_user_ownership_and_rls.sql` added `user_id` to `collections`, `notes` and `tags`, deleted the ownerless sample rows, made tag names unique per user, dropped the "TEMP no-auth" policies and "Anyone can read notes", revoked the anon grants, and added owner-only policies. `note_tags` rows are owned through their note.
- `npx supabase db push` without `--remote` tried to reach a local database and failed. The online project needs `--remote`.
- The `/notes` page showed no rows at first because RLS was on with no policies. The fix then was a temporary read-only policy, "Anyone can read notes" (now replaced by per-user policies). We did not disable RLS or use the secret key.
- Before the authentication lesson, the proxy allowed the exact path `/notes` without login. That exception is now removed.
- In an earlier session (Part 3), writing a file with PowerShell `>` saved it as UTF-16. That is why the rule above says to use `Set-Content -Encoding ascii` or write files directly.
- In an earlier session (Part 3), agent skills installed without `--agent claude-code` landed only in `.agents`, not in `.claude/skills`, so Claude Code did not find them.
- In PowerShell 5.1, `git commit -m` breaks when the message contains double quotes: the message is split and git reads the pieces as file paths. Write the message to a temporary file and use `git commit -F <file>`.
- `npx supabase migration new <name>` created the file but then hung in the agent's shell; the empty file was fine to fill in.
