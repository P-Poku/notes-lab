---
description: Security-scan only the files changed on this branch compared to main, with the Supabase, Next.js and Vercel scanners in parallel
---

# Security scan of changed files

Run a read-only security scan that covers only the files this branch changes compared to `main`, and merge the results into one report.

$ARGUMENTS

## 1. Find the changed files

Run `git diff --name-only $(git merge-base main HEAD)` (in PowerShell: `git diff --name-only (git merge-base main HEAD)`). This lists files changed by the branch's commits and by any uncommitted changes to tracked files. Also run `git ls-files --others --exclude-standard` to find new files that are not committed yet, and add them to the list.

Leave out deleted files.

If the list is empty, say that nothing on this branch differs from `main` and stop. Do not launch the scanners.

## 2. Dispatch the scanners

In a single message, launch these three agents in parallel with the Agent tool:

- `supabase-security-scanner`
- `nextjs-security-scanner`
- `vercel-security-scanner`

Give each one the full list of changed files, and tell it:

- Focus only on these files. Read other files only when you need them to judge a changed file, for example the policy behind a query or the caller of a changed function. Report only issues that are in, or caused by, the changed files.
- If none of the changed files is in your area, say "No changed files in scope" and stop.
- Report only. Do not edit, create or delete files, and do not change any setting.
- For each finding, give: severity, a short title, the location (file and line, or the setting or URL), the evidence, and the fix.

Wait until all three have finished before going on. If a scanner fails or could not run part of its checks, say so in the report. Do not guess its findings.

## 3. Skip accepted risks

Read the "Known, accepted risks" section of `docs/supabase-schema.md`. Drop every finding that matches an entry there, meaning the same issue in the same place. Count how many findings you dropped.

## 4. Merge duplicates

If more than one scanner reports the same issue in the same place, list it once. Use the highest severity any scanner gave it, and add a note such as "Flagged by: nextjs-security-scanner, vercel-security-scanner".

## 5. Report

Give one report, with no code changes:

1. The list of changed files that were scanned.
2. One summary line: how many findings at each severity, and "Skipped N findings already listed as known, accepted risks."
3. Four sections in this order: **Critical**, **High**, **Medium**, **Low**. Write "None found" under an empty section. Each finding shows its title, location, evidence and fix, and which scanner or scanners flagged it.
4. **Skipped (accepted risks):** one line per skipped finding, naming the accepted-risk entry it matched.
5. **Not checked:** what each scanner could not check or found out of scope, and why.

Do not fix anything. If the user wants fixes, they will ask in a follow-up.
