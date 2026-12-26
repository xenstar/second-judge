---
id: JM-102
title: Bind required checks to the final change
status: To Do
assignee: []
created_date: '2026-12-26T06:00:21Z'
updated_date: '2026-12-26T06:01:52Z'
field_updated_at:
  content: '2026-12-26T06:01:52.892Z'
labels: []
milestone: m-9
dependencies:
  - JM-101
priority: high
ordinal: 117000
workflow_history:
  - at: '2026-12-26T06:00:24Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 3 of 10. Extend src/evidence.ts and gate input validation. Derive required checks from trusted project rules. Keep existing clients compatible.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Capture command, exit status, test counts, artifact reference and exact revision including dirty diff from trusted runner.
- [ ] #2 Reject stale, missing, forged, skipped or failed required checks. A self-reported pass cannot replace execution.
- [ ] #3 Test identical revision with changed working files, clean pass and explicit inapplicability. Redact sensitive output.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
