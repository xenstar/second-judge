---
id: JM-106
title: Prevent repeated reviews without new evidence
status: To Do
assignee: []
created_date: '2026-12-26T06:00:36Z'
updated_date: '2026-12-26T06:01:59Z'
field_updated_at:
  content: '2026-12-26T06:01:59.031Z'
labels: []
milestone: m-9
dependencies:
  - JM-105
priority: high
ordinal: 121000
workflow_history:
  - at: '2026-12-26T06:00:39Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 7 of 10. Inspect existing gate deduplication and test/gate-preflight.test.mjs. Validate request, claims, evidence and exactly one diff representation before model calls.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Identical normalized inputs reuse the same result without another model call. Scope by task, change, evidence, requirements, model and policy version.
- [ ] #2 Test changed proof and changed code. Rewording alone cannot clear a blocker.
- [ ] #3 After three substantive evaluations of the same unresolved change, return a concrete blocker. No automatic retries or timeout approval.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
