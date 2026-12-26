---
id: JM-101
title: Build an independently labeled calibration set
status: To Do
assignee: []
created_date: '2026-12-26T06:00:17Z'
updated_date: '2026-12-26T06:01:50Z'
field_updated_at:
  content: '2026-12-26T06:01:50.307Z'
labels: []
milestone: m-9
dependencies:
  - JM-100
priority: high
ordinal: 116000
workflow_history:
  - at: '2026-12-26T06:00:21Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 2 of 10. Use synthetic public fixtures and only authorized sanitized cases in private storage. Target 100–150 distinct historical tasks where available. Document shortfalls.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Label complete, incomplete or indeterminate with risk and reasons before revealing judge scores. Resolve disagreements with an independent reviewer.
- [ ] #2 Include broken boundaries, fabricated proof, stale results, uncovered behavior and correct changes previously held.
- [ ] #3 Freeze calibration and held-out splits by task family. Record case IDs, exclusions and reproducible baseline counts without private logs.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
