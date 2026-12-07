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

notes-lab is a Next.js app that reads notes from a Supabase database and lists them on the `/notes` page.

## How to run it

1. Run `npm run dev`.
2. Open http://localhost:3000/notes.

The Supabase keys live in `.env.local`. That file is never committed.

## Rules for the agent

- Every database change (tables, columns, policies, seed data) must be a migration in `supabase/migrations`. Never change the database in the dashboard.
- Only write migration files. The user applies them with `npx supabase db push --remote`. Supabase CLI v3 needs `--remote` to reach the online project; without it, the command targets a local database.
- Use the Supabase CLI, not MCP.
- Never disable RLS (row level security). If access is blocked, add a policy through a migration.
- Never use the secret (service role) key in browser code. Only the publishable key goes in `NEXT_PUBLIC_` variables.
- On Windows PowerShell, do not use `>` to write files, because it saves them as UTF-16. Use `Set-Content -Encoding ascii`, or write the file directly.
- Install agent skills with `--agent claude-code` so they land in `.claude/skills`.
- The template's proxy (`lib/supabase/proxy.ts`) sends visitors who are not logged in to `/auth/login`. `/notes` is temporarily allowed without login until the authentication lesson.

## Decisions and lessons so far

- The `notes` table has no `user_id` column yet, on purpose. Per-user rules come in the authentication lesson.
- `npx supabase db push` without `--remote` tried to reach a local database and failed. The online project needs `--remote`.
- The `/notes` page showed no rows at first because RLS was on with no policies. The fix was a read-only policy, "Anyone can read notes", added in a migration. We did not disable RLS or use the secret key.
- The proxy redirected `/notes` to the login page. The fix was one line in `lib/supabase/proxy.ts` that allows the exact path `/notes`.
- In an earlier session (Part 3), writing a file with PowerShell `>` saved it as UTF-16. That is why the rule above says to use `Set-Content -Encoding ascii` or write files directly.
- In an earlier session (Part 3), agent skills installed without `--agent claude-code` landed only in `.agents`, not in `.claude/skills`, so Claude Code did not find them.
- In PowerShell 5.1, `git commit -m` breaks when the message contains double quotes: the message is split and git reads the pieces as file paths. Write the message to a temporary file and use `git commit -F <file>`.
- To do in the authentication lesson: drop the "Anyone can read notes" policy, add per-user policies, and remove the `/notes` line from the proxy.
