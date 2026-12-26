---
id: JM-107
title: Compare strict and candidate outcomes in shadow mode
status: To Do
assignee: []
created_date: '2026-12-26T06:00:40Z'
updated_date: '2026-12-26T06:02:00Z'
field_updated_at:
  content: '2026-12-26T06:02:00.619Z'
labels: []
milestone: m-9
dependencies:
  - JM-106
priority: high
ordinal: 122000
workflow_history:
  - at: '2026-12-26T06:00:43Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 8 of 10. Run both policies on identical frozen cases and saved model outputs. Keep strict authoritative. Report any missing fields as unmeasured.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Prove shadow results cannot issue receipts, update tasks or change live enforcement. Default off with offline replay command.
- [ ] #2 Report false approvals and false holds with denominators per risk, invalid requests, review counts, median attempts and disagreement IDs.
- [ ] #3 Investigate every critical false approval. Report proposed targets of zero critical misses, 90% low and 75% moderate correct-case approval, median at most two attempts and under 1% invalid requests. Keep held-out cases separate from tuning.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
