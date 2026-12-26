---
id: JM-111
title: Add opt-in model review and semantic criteria to completion runner
status: To Do
assignee:
  - '@assistant'
created_date: '2026-12-26T06:55:18Z'
labels:
  - Judge:Xen
milestone: m-10 - v0.21.0---completion-gate-evaluation
dependencies: []
ordinal: 126000
workflow_history:
  - at: '2026-12-26T06:55:22Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Allow the trusted completion runner to make an opt-in focused code-review call and semantic acceptance-criteria judgments through the configured Second Judge decision model. Stay advisory: never issue receipts, never approve high/critical risk, never change strict plugins, and give concrete reasons and corrections for every non-pass.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Policy can opt into focused model review and semantic criteria; validation rejects semantic criteria unless enabled and defaults keep model calls off.
- [ ] #2 Moderate-risk changes with focused review enabled are reviewed through the existing configured decision-model transport; high/critical risk still requires strict review plus human authorization.
- [ ] #3 Semantic criteria receive bounded diff and checked evidence, produce validated pass/fail/unresolved results with confidence, and never turn malformed or low-confidence answers into approval.
- [ ] #4 Identical revision and evidence reuse the stored model review without another model call; transient model unavailability fails closed with a retry action and does not consume the three-attempt budget.
- [ ] #5 Tests cover focused pass/block, semantic pass/fail/unresolved, malformed and unavailable responses, cache reuse, and report output; build and typecheck pass.
<!-- AC:END -->
