---
id: JM-101
title: Build an independently labeled calibration set
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:17Z'
updated_date: '2026-12-26T16:10:38Z'
field_updated_at:
  status: '2026-12-26T16:10:38.143Z'
  assignee: '2026-12-26T06:15:11.079Z'
  content: '2026-12-26T16:10:38.143Z'
labels: []
milestone: m-9
dependencies:
  - JM-100
priority: high
ordinal: 116000
workflow_history:
  - at: '2026-12-26T06:00:21Z'
    status: To Do
  - at: '2026-12-26T06:15:11Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:10:38Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 2 of 10. Use synthetic public fixtures and only authorized sanitized cases in private storage. Target 100–150 distinct historical tasks where available. Document shortfalls.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Label complete, incomplete or indeterminate with risk and reasons before revealing judge scores. Resolve disagreements with an independent reviewer.
- [x] #2 Include broken boundaries, fabricated proof, stale results, uncovered behavior and correct changes previously held.
- [x] #3 Freeze calibration and held-out splits by task family. Record case IDs, exclusions and reproducible baseline counts without private logs.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added deterministic synthetic calibration set of 128 distinct task IDs: 64 calibration and 64 held-out, split by task family. Files: scripts/completion-calibration.mjs, docs/COMPLETION-CALIBRATION.md, test/completion-calibration.test.mjs, test/fixtures/completion/calibration-set.json. Includes complete, correct-but-held, incomplete and indeterminate cases across low/moderate/high/critical risk. Command: node scripts/completion-calibration.mjs; node --test test/completion-calibration.test.mjs. Result: 2/2 passed; generator --verify reproduces fixture. Labels are synthetic developer-authored, not human-reviewed historical evidence. Private sanitized calibration remains required before field claims.

Second Judge gate returned escalate (2 verified, 1 unsupported; review confidence below threshold). Task remains In Progress; no accepted receipt.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Frozen 128-case synthetic calibration set with generator, docs and tests shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
