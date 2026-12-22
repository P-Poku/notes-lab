# Reflection

notes-lab is a small notes app built with Next.js (App Router, TypeScript),
Tailwind CSS and Supabase. This file looks back on the whole mid-sprint
project: what was built, how the work was organised, what the reviews found,
which problems came up, and a self-check at the end.

## What I built and how I scoped it

The scope was set by the four tables in the `public` schema, and each feature
was kept to what those tables support:

- **Four tables.** `notes`, `collections`, `tags` and `note_tags`. A note can
  be in one collection or none. Deleting a collection keeps its notes and
  clears their `collection_id`. Notes and tags are linked many-to-many through
  `note_tags`, and each note and tag pair appears only once. Deleting a note or
  a tag removes its `note_tags` rows. `notes.updated_at` is set by a database
  trigger, not by app code.
- **Notes CRUD (PR #1).** Create, open, edit and delete notes at `/notes`. The
  sidebar lists the notes and the editor sits next to it. On small screens the
  sidebar is stacked above the editor.
- **Collections (PR #2).** A "New collection" form, a sidebar grouped into
  collections that open and close, and a select in the editor that moves a
  note into a collection or out of it.
- **Tags, tag filter and search (PR #4).** Tags are added by name and created
  if they do not exist yet. Names that differ only in case use the same tag.
  The tag filter shows only notes that have **all** the selected tags, not
  notes that have any of them. Search covers the title and the body, updates
  while typing, and combines with the tag filter. The search and the filter
  are kept in the URL (`/notes?note=12&q=milk&tags=3,7`), because the proxy
  only allows the exact path `/notes` without login.
  *(Superseded by Sprint 2: `/notes` now requires login. See "Sprint 2" below.)*
- **Empty states.** There is a clear message for a collection with no notes,
  for a search with no results, and for tags that no note has all of.
- **Rename a collection (PR #5, the optional task).** A pencil button on each
  collection opens an inline form. Empty names are blocked in the form and
  again in the Server Action. The button is always visible, not only on hover,
  so it works on touch screens. No migration was needed, because the update
  grant and policy for `collections` already existed.

Out of scope on purpose: login and per-user data. The `notes` table has no
`user_id` yet, and temporary `TEMP no-auth:` RLS policies let anyone read and
write. The authentication lesson will replace them with per-user policies.

*(Superseded by Sprint 2: login and per-user data were added in PR #6 and
PR #7. See "Sprint 2" below.)*

## The workflow

- **One branch and one PR per feature.** PR #1 notes CRUD
  (`feat/notes-crud`), PR #2 collections (`feat/collections`), PR #3 lint
  configuration (`chore/lint-config`), PR #4 tags and search
  (`feat/tags-search`), and PR #5 rename a collection
  (`feat/rename-collection`). Each PR is made of small commits with clear
  messages, for example data access first, then components, then wiring them
  into the page.
- **`CLAUDE.md` rules.** The project rules are written down for the agent:
  the stack, the Supabase clients to use, all data access through
  `lib/db.ts`, the table descriptions, the feature rules (all-tags filter,
  search, empty states) and the workflow. `AGENTS.md` adds rules learned along
  the way: database changes only as migrations, never disable RLS, use
  `--remote` with the CLI, and the PowerShell file-writing and commit-message
  rules.
- **Docs with cited sources.** The first time a supabase-js feature is used,
  its official example is saved in `docs/` with `Source: <url>` on the first
  line. There are now references for `select`, `insert`, `update`, `delete`,
  `eq`, `order`, `single`, `maybeSingle`, `in`, `or`, `ilike`, selecting
  through a join table, and an embedded count.
- **Review before merging.** PR #1 was reviewed in a new session, and PR #2
  with a third-party command. Both reviews are described below.

## PR #1: diff review in a new session

PR #1 (`feat/notes-crud` into `main`) adds creating, editing and deleting
notes at `/notes`. Before merging it, a new Claude Code session reviewed it.
That session had not written the code. It read `CLAUDE.md`, got the diff with
`gh pr diff 1`, and checked it against every rule. It did not change any files.

### Main finding: the docs rule was skipped

**Medium 1** was the most important result. `CLAUDE.md` says that the first
time a supabase-js feature is used, the agent must search the official
Supabase docs, paste the example from the docs as it is, put the source URL
on the first line, and save the reference in `docs/`. The agent that wrote PR
#1 used `insert`, `update`, `delete`, `eq`, `order`, `single` and
`maybeSingle` for the first time and saved no reference for any of them. Only
`docs/supabase-js-select.md`, from an earlier lesson, existed.

The code itself followed the other rules: all data access goes through
`lib/db.ts`, the generated types are used, and no secret key is in browser
code. The agent followed the rules about code, which are easy to check in
the diff. It skipped a rule about how to work, which leaves no sign in the
code. A new session that reads `CLAUDE.md` and then the diff caught the
missing files right away.

**Lesson:** after a feature is built, review it in a new session that checks
the diff against `CLAUDE.md`. Workflow rules, such as the docs rule, are the
easiest ones for the agent to skip.

### All findings

| # | Severity | Finding | Status |
|---|----------|---------|--------|
| - | High | None | - |
| 1 | Medium | No `docs/` references for supabase-js methods used for the first time | Fixed in this PR |
| 2 | Medium | A database error while loading one note showed the generic Next.js error page | Fixed in this PR |
| 3 | Low | The "No notes yet" message appeared twice, in the sidebar and in the main panel | Fixed in this PR |
| 4 | Low | `lib/db.ts` has no `import "server-only"` guard | Postponed |
| 5 | Low | The app counts title length in UTF-16 code units, but the database counts characters | Postponed |
| 6 | Low | Raw database error text is shown to the user | Postponed |
| 7 | Low | The Server Actions have no login check | Postponed to the authentication lesson |

### Fixed in this PR

- **Medium 1:** added `docs/supabase-js-insert.md`, `-update.md`,
  `-delete.md`, `-eq.md`, `-order.md`, `-single.md` and `-maybesingle.md`.
  Each one was fetched from its official page under
  `https://supabase.com/docs/reference/javascript/` and starts with a
  `Source: <url>` line.
- **Medium 2:** `Workspace` in `app/notes/page.tsx` now catches errors from
  `getNote()` and shows a "Could not load note" message, the same way the
  list load does.
- **Low 3:** the sidebar no longer shows its own empty message. "No notes
  yet" appears once, in the main panel.

### Postponed, and why

- **Low 4 to 6, later.** None of them causes a bug today. The only client
  component that imports from `lib/db.ts` imports a type, so the missing
  `server-only` guard has no effect yet. Titles near 500 characters that use
  emoji are rare. Raw error messages are useful while learning. They will be
  handled in a later cleanup branch.
- **Low 7, in the authentication lesson.** The Server Actions have no login
  check on purpose. The `TEMP no-auth:` RLS policies let anyone read and
  write until users exist. The authentication lesson will drop those
  policies, add per-user policies, and add login checks in the actions.

## PR #2: /refactor-clean review (third-party command from wshobson/commands)

PR #2 (`feat/collections` into `main`) adds collections: a "New collection"
form, a sidebar grouped into expandable collections, and a select in the
editor that moves a note to a collection.

This time the review used a third-party slash command, `/refactor-clean`
("Refactor and Clean Code"), from the community repository
`wshobson/commands` on GitHub. It was added to the project in commit
`2744c56` as `.claude/commands/refactor-clean.md`. The command asks for a
full refactoring: analysis, refactored code, tests, a migration guide and
metrics. That is more than a review needs, so it was run with narrower
arguments: review only the diff from `gh pr diff 2`, change no files, and
list the most important findings with file and line, grouped by priority.

**Lesson:** a third-party command is a starting point, not a fixed script.
Its arguments can narrow it to the job at hand. Also, the first run failed
because PR #2 did not exist yet: the branch had never been pushed. The agent
stopped and asked instead of quietly reviewing the local branch.

### Top findings

| # | Priority | Finding | Status |
|---|----------|---------|--------|
| 1 | High | Moving a note to a collection changed `updated_at`, so the note jumped to the top of the list | Fixed in this PR |
| 2 | High | With no note selected, all groups started closed, so notes could be hidden | Fixed in this PR |
| 3 | High | If collections failed to load, the whole page showed an error instead of the notes | Fixed in this PR |
| 4 | Medium | The 100-character limit for collection names is written in two files | Postponed |
| 5 | Medium | `notes-sidebar.tsx` groups, tracks open state and renders in one component | Postponed |
| 6 | Medium | Raw database error text is shown to the user | Postponed |
| 7 | Medium | A note whose collection is not loaded shows as "Uncollected" in the sidebar, but the editor select keeps the old id | Postponed |
| 8-13 | Low | Small UI and style points: error not cleared while typing, Escape works while saving, duplicate collection names, fixed element id, grouping loop, redundant `String()` | Postponed |

### Fixed in this PR

- **High 1:** a new migration,
  `20261207160000_notes_updated_at_only_on_content_change.sql`, recreates the
  `notes_set_updated_at` trigger with a `WHEN` condition, so it fires only
  when `title` or `body` changes. This had to be a migration, because
  `CLAUDE.md` says app code must not set `updated_at`. It takes effect after
  `npx supabase db push --remote`. The types do not change.
- **High 2:** `NotesSidebar` opens the selected note's group. With no note
  selected, it opens "Uncollected", or the only group if there is just one.
- **High 3:** `app/notes/page.tsx` loads notes and collections with
  `Promise.allSettled`. A notes error still shows the error message. A
  collections error now shows a short warning in the sidebar, and the notes
  appear under "Uncollected".

### Postponed, and why

- **Medium 4 and 5, in the tag filter and search branch.** Both are about
  structure, not bugs. The tag filter and search will change the sidebar
  anyway, so splitting it now would mean doing the work twice. The shared
  length limit fits the same cleanup.
- **Medium 6, later cleanup branch.** It was already postponed in PR #1
  (Low 6). Raw messages are useful while learning, and it should be fixed
  once for all actions, not only the new ones.
- **Medium 7, later.** It only happens when collections fail to load, or a
  collection is deleted while the page is open, and there is no delete
  button for collections yet.
- **Low 8 to 13, later.** Small points with no effect on data. They can go
  into the same cleanup branch.

**Follow-up:** Medium 4 was done in PR #5. The rename form needed the same
limit a third time, so the limit now lives in one place, `lib/limits.ts`,
and the new and rename forms and the Server Actions all use it.

## Problems and how they were solved

### Dashboard changes vs. migrations

`collections`, `tags`, `note_tags` and new `notes` columns were first created
in the Supabase dashboard. The online database then no longer matched the
migration files, which goes against the rule that every database change is a
migration. `supabase db pull` would normally write that migration, but it
needs Docker, which this machine does not run. So the migration
`20261207053855_record_dashboard_schema_changes.sql` was written by hand from
the online database's catalog. Because those changes already existed online,
it was not run there. Instead it was marked as applied with
`npx supabase migration repair --status applied 20261207053855 --remote`.
Migration history and the online database match again, and the file still
builds the schema on a fresh database. From then on the dashboard was used
only to look, never to change anything.

### Missing grants: new tables are not exposed automatically

New tables are not exposed to the API automatically. RLS policies alone were
not enough, because policies only filter rows. The `anon` and `authenticated`
roles also need table privileges, and this project's default privileges gave
them none on the new tables. The fix was explicit `grant select, insert, update, delete`
statements in the same migration as the policies. RLS stayed on, and the
secret key was never used.

### `db push` needs `--remote` with CLI v3

`npx supabase db push` without `--remote` tried to reach a local database and
failed. Supabase CLI v3 targets the local database by default. The online
project needs `npx supabase db push --remote`. This is now a rule in
`AGENTS.md`.

### The template proxy redirected `/notes`

The starter template's proxy (`lib/supabase/proxy.ts`) sends visitors who are
not logged in to the login page, so `/notes` was never shown. The fix was one
line that allows the exact path `/notes` without login, until the
authentication lesson. This is also why the search, the tag filter and the
selected note are kept in the query string and not in the path.
*(Superseded by Sprint 2: this exception was removed, and `/notes` now
requires login.)*

### Slow lint because `.next` was not ignored (PR #3)

`npm run lint` ran `eslint .` over the whole folder, including the `.next`
build output. It ran for minutes and then failed. PR #3 tells ESLint to
ignore generated folders (`.next`, `out`, `build`, `coverage`,
`node_modules`, `supabase/.temp`, `next-env.d.ts`). It also replaced a
`require()` in `tailwind.config.ts` with an import. Lint is now fast and
passes. This was its own small PR, because it is tooling, not a feature.

### PowerShell quoting

Two PowerShell 5.1 problems came up. First, writing a file with `>` saved it
as UTF-16, so files are now written directly or with
`Set-Content -Encoding ascii`. Second, `git commit -m` broke when the message
contained double quotes: PowerShell split the message and git read the pieces
as file paths. The fix is to write the message to a temporary file and use
`git commit -F <file>`. Both rules are in `AGENTS.md`.

### The all-tags filter, tested on purpose

The rule says the tag filter shows notes that have **every** selected tag. An
"any of the tags" filter is easier to write by mistake, and it looks correct
when only one tag is selected. The two only behave differently when two or
more tags are selected and some note has only some of them. So I tested
exactly that case on purpose: I selected two tags, checked that a note with
both tags was shown, and checked that a note with only one of them was
hidden. The code counts `note_tags` rows per note and keeps only notes that
appear once for each selected tag.

## Self-check against the review checklist

| # | Checklist item | Done? | Notes |
|---|----------------|-------|-------|
| 1 | Four tables with the required columns and relations | Yes | `notes`, `collections`, `tags`, `note_tags`; delete rules as in `CLAUDE.md` |
| 2 | Every database change is a migration in `supabase/migrations` | Yes | The early dashboard changes were recorded afterwards with a migration and `migration repair` |
| 3 | RLS stays on; access is added with policies, not by disabling RLS | Yes | Temporary `TEMP no-auth:` policies until the authentication lesson. *(Superseded by Sprint 2: replaced by per-user policies in PR #6.)* |
| 4 | No secret (service role) key in browser code; `.env.local` not committed | Yes | Only the publishable key is in `NEXT_PUBLIC_` variables; `.gitignore` ignores every `.env*` file except `.env.example` |
| 5 | All reads and writes go through `lib/db.ts` | Yes | No component or page calls `supabase.from()` |
| 6 | Generated types from `database.types.ts` are used | Yes | |
| 7 | Notes: create, read, update, delete | Yes | PR #1 |
| 8 | Collections: create and assign notes | Yes | PR #2 |
| 9 | Tags with a filter that requires all selected tags | Yes | PR #4; tested with a note that has only one of two selected tags |
| 10 | Search over title and body, live while typing, respects the tag filter | Yes | PR #4 |
| 11 | Empty states: empty collection, no search results, no notes with the selected tags | Yes | Each has its own message |
| 12 | Layout works on mobile | Yes | Stacked layout on small screens; the rename button is always visible |
| 13 | Optional task: rename a collection, no empty names | Yes | PR #5 |
| 14 | One feature branch and one PR per feature | Yes | PR #1 to #5 |
| 15 | Small commits with clear messages | Yes | |
| 16 | Diff reviewed before merging | Yes | Documented reviews for PR #1 (new session) and PR #2 (`/refactor-clean`) |
| 17 | A separate documented review for every PR | No | PR #3, #4 and #5 have no separate review section here |
| 18 | First use of each supabase-js feature saved in `docs/` with its source | Yes | Missed in PR #1 at first, fixed in the same PR |
| 19 | `tsc` and lint pass | Yes | Checked again on PR #5 |
| 20 | Known gaps fixed | No | Postponed: `server-only` guard, raw error messages, login checks in Server Actions. *(Superseded: login checks in Server Actions were added in PR #6. The `server-only` guard and fixed, safe error messages were added in PR #20, the security audit.)* |

## Sprint 2

Sprint 2 added login and per-user data.

- **PR #6 (add auth).** Sign-up, sign-in and sign-out with Supabase Auth. A
  migration added `user_id` to every table and replaced the temporary
  `TEMP no-auth:` policies with per-user RLS policies. `requireUser()` checks
  the session on the server before `/notes` and its Server Actions load or
  change data.
- **PR #7 (auth hardening).** Fixes for the remaining gaps. The most important
  one is commit `f454d44`. The proxy used `startsWith("/auth")`, so a path
  like `/authors` was also open without login. Now only `/`, `/login`, `/auth`
  and the pages under `/auth/` are open. *(Since PR #20, the security audit,
  `/login` is no longer open: only `/`, `/auth` and `/auth/*`.)*

Since the Sprint 2 review, all project rules live in AGENTS.md, and CLAUDE.md
was removed.

### What I learned

The check that a user is signed in must happen on the server, because the
browser can be bypassed. RLS protects the data inside the database itself, so
even someone who skips the app cannot read other users' notes. Together they
are two layers of protection.

### What was hard

The hardest part was explaining what I had built. In the review I struggled
to explain the data model: how a note is saved and why the schema looks the
way it does. I went through the feedback point by point and practised
explaining the tables, `user_id` and the RLS policies in my own words until I
could do it without help.

### Two-account test

1. I signed in with account A and created notes.
2. I signed out and opened `/notes` directly. I was sent to the sign-in page.
3. I signed in with account B. It saw no notes, collections or tags from
   account A, and it could create its own note.
4. A query in the Supabase SQL Editor showed that each note's `user_id`
   matches its owner.

Result: passed. Each user sees only their own data.
