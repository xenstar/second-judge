---
id: JM-106
title: Prevent repeated reviews without new evidence
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:36Z'
updated_date: '2026-12-26T16:11:48Z'
field_updated_at:
  status: '2026-12-26T16:11:48.580Z'
  assignee: '2026-12-26T06:22:30.925Z'
  content: '2026-12-26T16:11:48.580Z'
labels: []
milestone: m-9
dependencies:
  - JM-105
priority: high
ordinal: 121000
workflow_history:
  - at: '2026-12-26T06:00:39Z'
    status: To Do
  - at: '2026-12-26T06:22:30Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:11:48Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 7 of 10. Inspect existing gate deduplication and test/gate-preflight.test.mjs. Validate request, claims, evidence and exactly one diff representation before model calls.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Identical normalized inputs reuse the same result without another model call. Scope by task, change, evidence, requirements, model and policy version.
- [x] #2 Test changed proof and changed code. Rewording alone cannot clear a blocker.
- [x] #3 After three substantive evaluations of the same unresolved change, return a concrete blocker. No automatic retries or timeout approval.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added completionFingerprint and evaluateWithLedger in src/completion.ts. Fingerprint hashes only substantive inputs scoped by task, model, policy version, revision, changed files, operations, requirement/criterion IDs and evidence refs, trusted rules, evidence/check outputs, and human authorization; request/criterion/message paraphrases and confidence-only rerolls do not create a new attempt. Identical fingerprints reuse stored decision without evaluator call. Three substantive unresolved evaluations yield a concrete evaluation_limit_reached blocker and no fourth call; approval clears the unresolved counter. Files: src/completion.ts, test/completion-ledger.test.mjs. Commands: npm run build; node --test test/completion-ledger.test.mjs. Result: 4/4 passed. Limitation: pure in-memory ledger API; persistence/shadow CLI wiring comes in JM-107.

Second Judge gate returned escalate (3/3 claims verified, review/safety confidence below threshold). Task remains In Progress; no accepted receipt.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Evaluation deduplication and unresolved-attempt cap shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
