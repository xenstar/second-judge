---
id: JM-105
title: Separate blocking defects from advisory findings
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:33Z'
updated_date: '2026-12-26T16:11:32Z'
field_updated_at:
  status: '2026-12-26T16:11:32.701Z'
  assignee: '2026-12-26T06:20:34.159Z'
  content: '2026-12-26T16:11:32.701Z'
labels: []
milestone: m-9
dependencies:
  - JM-104
priority: high
ordinal: 120000
workflow_history:
  - at: '2026-12-26T06:00:35Z'
    status: To Do
  - at: '2026-12-26T06:20:34Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:11:32Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 6 of 10. Add a pure candidate policy alongside strict scoring in src/lib.ts. Leave strict behavior and secondjudge_decide unchanged.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Low risk requires complete current evidence and no material concerns. Moderate risk also requires focused review. Preserve strict review and required authorizations for higher risk.
- [x] #2 Paired tests show harmless scope uncertainty can be advisory while uncertain correctness, unmet requirements and unsafe changes block.
- [x] #3 Return reasons and next actions. Missing signals, invalid results and material uncertainty never produce approval. No global threshold reduction.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added pure candidate policy evaluateCandidate alongside existing strict scoring without changing strict behavior. Low risk requires complete checks/criteria and no blockers; moderate requires focused review status pass with no material concerns; high/critical require strict approval plus explicit human authorization bound to the reviewed diff and task_completion scope. Advisory findings never block; material/contradictory/unknown findings block. Candidate never grants privileged permission (taskCompletionOnly true). Updated calibration fixture format with evidence and trusted rules, regenerated 128 cases. Files: src/completion.ts, scripts/completion-calibration.mjs, test/fixtures/completion/calibration-set.json, test/completion-policy.test.mjs, test/completion-calibration.test.mjs. Commands: npm run build; node scripts/completion-calibration.mjs; node --test test/completion-policy.test.mjs plus prior completion tests. Result: 15/15 passed. Limitation: pure evaluator and fixture rule loader only; not active in live hooks or MCP defaults.

Second Judge gate returned escalate (3/3 claims verified, review confidence below threshold). Task remains In Progress; no accepted receipt.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Blocking defects separated from advisory findings shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
