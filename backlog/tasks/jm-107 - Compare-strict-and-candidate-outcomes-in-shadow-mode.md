---
id: JM-107
title: Compare strict and candidate outcomes in shadow mode
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:40Z'
updated_date: '2026-12-26T16:12:03Z'
field_updated_at:
  status: '2026-12-26T16:12:03.045Z'
  assignee: '2026-12-26T06:23:58.956Z'
  content: '2026-12-26T16:12:03.045Z'
labels: []
milestone: m-9
dependencies:
  - JM-106
priority: high
ordinal: 122000
workflow_history:
  - at: '2026-12-26T06:00:43Z'
    status: To Do
  - at: '2026-12-26T06:23:58Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:12:03Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 8 of 10. Run both policies on identical frozen cases and saved model outputs. Keep strict authoritative. Report any missing fields as unmeasured.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Prove shadow results cannot issue receipts, update tasks or change live enforcement. Default off with offline replay command.
- [x] #2 Report false approvals and false holds with denominators per risk, invalid requests, review counts, median attempts and disagreement IDs.
- [x] #3 Investigate every critical false approval. Report proposed targets of zero critical misses, 90% low and 75% moderate correct-case approval, median at most two attempts and under 1% invalid requests. Keep held-out cases separate from tuning.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Extended offline completion CLI with shadow command. Added synthetic saved strict captures to frozen fixture; shadow compares strict replay and candidate on identical cases, reports per-risk correct-case approval, false approvals, false holds, required human holds, disagreements, invalid requests, review counts, median attempts and target assessment. Calibration/held-out and all reports separate. Shadow declares strict live authority, default off, no task mutation, no receipts. Also fixed neutral rename operation so rename risk comes from changeType. Files: scripts/completion-gate.mjs, scripts/completion-calibration.mjs, test/fixtures/completion/calibration-set.json, src/completion.ts, test/completion-shadow.test.mjs. Commands: npm run build; node scripts/completion-gate.mjs shadow test/fixtures/completion/calibration-set.json --split=calibration; node --test test/completion-shadow.test.mjs test/completion-calibration.test.mjs test/completion-ledger.test.mjs. Result: 8/8 passed; synthetic offline reports only, not field validation.

Second Judge gate returned escalate (3/3 claims verified, review confidence below threshold). Task remains In Progress; no accepted receipt.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Offline strict-versus-candidate shadow comparison and risk metrics shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
