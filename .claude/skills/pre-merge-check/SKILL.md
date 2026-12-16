---
name: pre-merge-check
description: Before merging a PR, find agent leftovers and docs the diff made stale, and fix them.
---
1. Read `git diff main`.
2. Leftovers: unused files and exports, template pages, commented-out code, TODOs, scratch files.
3. Stale docs: every claim in README.md, AGENTS.md, docs/, REFLECTION.md the diff now contradicts.
4. List each finding with file:line, fix it in this branch, then re-run `npm run lint` and `npm run build`.
