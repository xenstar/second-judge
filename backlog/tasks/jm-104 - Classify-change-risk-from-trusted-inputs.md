---
id: JM-104
title: Classify change risk from trusted inputs
status: To Do
assignee: []
created_date: '2026-12-26T06:00:29Z'
updated_date: '2026-12-26T06:01:55Z'
field_updated_at:
  content: '2026-12-26T06:01:55.881Z'
labels: []
milestone: m-9
dependencies:
  - JM-103
priority: high
ordinal: 119000
workflow_history:
  - at: '2026-12-26T06:00:32Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 5 of 10. Define risk rules from changed paths, operations and project policy. Document examples and precedence in docs/TOOLS.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Tests distinguish isolated copy, ordinary feature, authentication or migration, and irreversible production actions.
- [ ] #2 Highest applicable risk wins across files and renames. Unknown scope requires review. Caller labels cannot downgrade risk.
- [ ] #3 Keep task completion separate from permission to deploy or perform privileged operations.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
