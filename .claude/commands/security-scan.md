---
description: Run the Supabase, Next.js and Vercel security scanners in parallel and merge their findings into one report
---

# Security scan

Run a full, read-only security scan of this project and merge the results into one report.

$ARGUMENTS

## 1. Dispatch the scanners

In a single message, launch these three agents in parallel with the Agent tool:

- `supabase-security-scanner`
- `nextjs-security-scanner`
- `vercel-security-scanner`

Tell each one:

- Scan the whole project in your area.
- Report only. Do not edit, create or delete files, and do not change any setting.
- For each finding, give: severity, a short title, the location (file and line, or the setting or URL), the evidence, and the fix.

Wait until all three have finished before going on. If a scanner fails or could not run part of its checks, say so in the report. Do not guess its findings.

## 2. Skip accepted risks

Read the "Known, accepted risks" section of `docs/supabase-schema.md`. Drop every finding that matches an entry there, meaning the same issue in the same place. Count how many findings you dropped.

## 3. Merge duplicates

If more than one scanner reports the same issue in the same place, list it once. Use the highest severity any scanner gave it, and add a note such as "Flagged by: nextjs-security-scanner, vercel-security-scanner".

## 4. Report

Give one report, with no code changes:

1. One summary line: how many findings at each severity, and "Skipped N findings already listed as known, accepted risks."
2. Four sections in this order: **Critical**, **High**, **Medium**, **Low**. Write "None found" under an empty section. Each finding shows its title, location, evidence and fix, and which scanner or scanners flagged it.
3. **Skipped (accepted risks):** one line per skipped finding, naming the accepted-risk entry it matched.
4. **Not checked:** what each scanner could not check, and why.

Do not fix anything. If the user wants fixes, they will ask in a follow-up.
