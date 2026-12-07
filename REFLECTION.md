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
#1 used `insert`, `update`, `delete`, `eq`, `single` and `maybeSingle` for
the first time and saved no reference for any of them. Only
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
  `-delete.md`, `-eq.md`, `-single.md` and `-maybesingle.md`. Each one was
  fetched from its official page under
  `https://supabase.com/docs/reference/javascript/` and starts with a
  `Source: <url>` line. The review also listed `.order()`, but it was not
  part of this fix and still has no reference file.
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
