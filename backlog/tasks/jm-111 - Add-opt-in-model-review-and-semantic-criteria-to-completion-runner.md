---
id: JM-111
title: Add opt-in model review and semantic criteria to completion runner
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:55:18Z'
updated_date: '2026-12-26T16:12:53Z'
field_updated_at:
  status: '2026-12-26T16:12:53.665Z'
  assignee: '2026-12-26T06:56:10.161Z'
  labels: '2026-12-26T06:56:10.161Z'
  content: '2026-12-26T16:12:53.665Z'
labels: []
milestone: m-10 - v0.21.0---trusted-completion-runner
dependencies: []
ordinal: 126000
workflow_history:
  - at: '2026-12-26T06:55:22Z'
    status: To Do
  - at: '2026-12-26T06:56:10Z'
    from: To Do
    status: In Progress
  - at: '2026-12-26T07:08:58Z'
    checked: {ac: [1, 2, 3, 4, 5]}
  - at: '2026-12-26T16:12:53Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Allow the trusted completion runner to make an opt-in focused code-review call and semantic acceptance-criteria judgments through the configured Second Judge decision model. Stay advisory: never issue receipts, never approve high/critical risk, never change strict plugins, and give concrete reasons and corrections for every non-pass.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Policy can opt into focused model review and semantic criteria; validation rejects semantic criteria unless enabled and defaults keep model calls off.
- [x] #2 Moderate-risk changes with focused review enabled are reviewed through the existing configured decision-model transport; high/critical risk still requires strict review plus human authorization.
- [x] #3 Semantic criteria receive bounded diff and checked evidence, produce validated pass/fail/unresolved results with confidence, and never turn malformed or low-confidence answers into approval.
- [x] #4 Identical revision and evidence reuse the stored model review without another model call; transient model unavailability fails closed with a retry action and does not consume the three-attempt budget.
- [x] #5 Tests cover focused pass/block, semantic pass/fail/unresolved, malformed and unavailable responses, cache reuse, and report output; build and typecheck pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added opt-in model review and semantic criteria to the runner. Policy model_review defaults off; validation rejects semantic criteria unless model_review.semantic_criteria=true. Focused review runs only for moderate risk via existing decision-model transport; high/critical still require strict review + human authorization. Semantic criteria receive bounded snapshot patch and check metadata, require valid choice+confidence >= min_confidence, and fail closed on malformed/low-confidence answers. Ledger caches model-backed decisions by exact revision/evidence/model; model unavailability returns review without writing ledger or consuming retry attempts. Fixed evaluateCriteria to report criterion_unverified for required unknown status. Docs updated.

Second Judge gate returned escalate (5 verified, 5 needs_review, 0 contradicted; incomplete_context from large diff and review/safety confidence below auto). Task remains In Progress; no accepted receipt, no operator override.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Opt-in focused model review and semantic criteria shipped in v0.21.0; all 5 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
