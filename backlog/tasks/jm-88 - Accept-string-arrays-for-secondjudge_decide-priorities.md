---
id: JM-88
title: Accept string arrays for secondjudge_decide priorities
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-18T09:23:35Z'
updated_date: '2026-12-19T17:23:48Z'
labels: []
dependencies: []
modified_files:
  - src/server.ts
  - test/mock.test.mjs
  - docs/TOOLS.md
  - skills/secondjudge/reference/tools.md
  - plugins/secondjudge/skills/secondjudge/reference/tools.md
priority: high
type: bug
ordinal: 87000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Agents calling secondjudge_decide naturally pass priorities as a string array. The advertised MCP schema accepts only a string, so clients reject the call before the handler with the misleading "priorities is required" message. Accept and advertise both a non-empty string and a non-empty array of non-empty strings, normalize arrays to newline-joined text before enforcing the 2000-character cap, and align tool descriptions, docs, skill copies, and regression tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 secondjudge_decide advertises priorities as string or non-empty string array and accepts both through MCP.
- [x] #2 Array priorities are preserved as newline-joined text; empty arrays, blank elements, non-string elements, and normalized text over 2000 characters are rejected before any model request with clear guidance.
- [x] #3 Existing missing/invalid priorities behavior and all other decide fields are unchanged.
- [x] #4 Tool description, docs/TOOLS.md, both skill/reference copies, and tests document and cover both shapes.
- [x] #5 npm run build, npm run typecheck, and npm test pass and the fix is merged locally into main before any remote publish.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Backlog cleanup audit (2026-12-19): Confirmed complete. Commit 3498e30 (PR #16) is merged on main and shipped in v0.19.0. secondjudge_decide validates and advertises string or non-empty string-array priorities, trims/normalizes arrays to newline text before the 2,000-character cap, rejects empty/blank/non-string/oversize inputs before provider requests, and preserves other fields. Docs and both skill copies were updated; mock tests and current full build/typecheck/test suite pass (527/527). No auto-accept receipt was recorded; owner explicitly directed completed backlog items be marked Done on 2026-12-19.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed string-array priorities support for secondjudge_decide. The schema advertises and accepts a non-empty string or non-empty array of non-empty strings, array items are trimmed and joined with newlines before the 2,000-character cap, invalid shapes fail clearly before any provider request, and other decide fields are unchanged. Docs, both skill/reference copies, and regression tests cover both shapes; merged in PR #16 and released in v0.19.0. Current full suite passes 527/527.
<!-- SECTION:FINAL_SUMMARY:END -->
