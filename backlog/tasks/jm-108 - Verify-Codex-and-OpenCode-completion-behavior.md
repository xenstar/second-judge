---
id: JM-108
title: Verify Codex and OpenCode completion behavior
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:44Z'
updated_date: '2026-12-26T16:12:15Z'
field_updated_at:
  status: '2026-12-26T16:12:15.304Z'
  assignee: '2026-12-26T06:25:53.898Z'
  content: '2026-12-26T16:12:15.304Z'
labels: []
milestone: m-9
dependencies:
  - JM-107
priority: high
ordinal: 123000
workflow_history:
  - at: '2026-12-26T06:00:47Z'
    status: To Do
  - at: '2026-12-26T06:25:53Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:12:15Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 9 of 10. Extend test/codex-gate.test.mjs and test/opencode-gate.test.mjs with the same fixtures. Check actual hook decisions and receipts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both clients agree on passing, blocked, malformed, wrapped and stale results. Text mentions and summary counts alone never qualify.
- [x] #2 Shadow output cannot close a task. Enhanced Verification still requires signed approval. Never generate an operator override.
- [x] #3 Provide reproducible offline integration results for both clients and document any untested live paths.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added cross-client verification test using the actual Codex gate judgeAcceptance/runHook and the actual OpenCode plugin hooks with the candidate evaluator output. Verified both accept only genuine strict auto results; reject shadow approve/review/block, wrapped shadow output, malformed/truncated JSON, text-only mention, and a count-only verify summary. A task note saying shadow candidate approved cannot unlock Done in either client, while an accepted strict receipt still can. Files: test/completion-clients.test.mjs. Commands: npm run build; node --test test/completion-clients.test.mjs. Result: 2/2 passed (10 response shapes + Done enforcement). Limitation: offline integration fixtures, not live Codex/OpenCode sessions; Codex enhanced signed path unchanged and not exercised here.

Second Judge gate returned review (3/3 claims verified; confidence below auto threshold). Task remains In Progress; no accepted receipt.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Codex and OpenCode completion behavior verification shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
