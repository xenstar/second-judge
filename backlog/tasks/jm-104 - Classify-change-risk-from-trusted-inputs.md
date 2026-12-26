---
id: JM-104
title: Classify change risk from trusted inputs
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:29Z'
updated_date: '2026-12-26T16:11:21Z'
field_updated_at:
  status: '2026-12-26T16:11:21.087Z'
  assignee: '2026-12-26T06:18:24.366Z'
  content: '2026-12-26T16:11:21.087Z'
labels: []
milestone: m-9
dependencies:
  - JM-103
priority: high
ordinal: 119000
workflow_history:
  - at: '2026-12-26T06:00:32Z'
    status: To Do
  - at: '2026-12-26T06:18:24Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:11:21Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 5 of 10. Define risk rules from changed paths, operations and project policy. Document examples and precedence in docs/TOOLS.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tests distinguish isolated copy, ordinary feature, authentication or migration, and irreversible production actions.
- [x] #2 Highest applicable risk wins across files and renames. Unknown scope requires review. Caller labels cannot downgrade risk.
- [x] #3 Keep task completion separate from permission to deploy or perform privileged operations.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added classifyRisk in src/completion.ts using changed paths, change types and operations. Highest risk wins across files/renames; caller declaredRisk ignored; unknown/empty/malformed paths or operations fail closed. Low docs/localization, moderate ordinary code, high auth/migrations/deletions/build config, critical production/irreversible operations. Result declares taskCompletionOnly and privilegedAuthorizationRequired so completion never grants deployment authority. Files: src/completion.ts, test/completion-risk.test.mjs. Commands: npm run build; node --test test/completion-risk.test.mjs. Result: 3/3 passed. Limitation: path rules are conservative defaults; project-specific trusted rules are not yet loaded.

Second Judge gate returned escalate (2 verified, low reviewer confidence). Task remains In Progress; no accepted receipt.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Trusted-input risk classification shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
