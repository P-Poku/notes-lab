# Reflection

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
