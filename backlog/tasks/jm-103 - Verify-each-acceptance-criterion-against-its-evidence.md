---
id: JM-103
title: Verify each acceptance criterion against its evidence
status: To Do
assignee: []
created_date: '2026-12-26T06:00:25Z'
updated_date: '2026-12-26T06:01:54Z'
field_updated_at:
  content: '2026-12-26T06:01:54.397Z'
labels: []
milestone: m-9
dependencies:
  - JM-102
priority: high
ordinal: 118000
workflow_history:
  - at: '2026-12-26T06:00:28Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 4 of 10. In src/server.ts map the original requirements to stable criterion IDs. Use deterministic checks for observable facts and judgment for behavior coverage.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Return each criterion with evidence reference, verdict and specific missing proof or corrective action.
- [ ] #2 Test a green suite missing a requested boundary, a contradiction and fully covered behavior.
- [ ] #3 Omitted required criteria, unknown IDs, truncated evidence and invalid responses cannot yield approval.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
