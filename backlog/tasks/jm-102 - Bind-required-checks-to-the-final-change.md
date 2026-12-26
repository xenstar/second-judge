---
id: JM-102
title: Bind required checks to the final change
status: In Progress
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:21Z'
updated_date: '2026-12-26T06:16:29Z'
field_updated_at:
  status: '2026-12-26T06:16:18.704Z'
  assignee: '2026-12-26T06:16:18.704Z'
  content: '2026-12-26T06:16:29.403Z'
labels: []
milestone: m-9
dependencies:
  - JM-101
priority: high
ordinal: 117000
workflow_history:
  - at: '2026-12-26T06:00:24Z'
    status: To Do
  - at: '2026-12-26T06:16:18Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 3 of 10. Extend src/evidence.ts and gate input validation. Derive required checks from trusted project rules. Keep existing clients compatible.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Capture command, exit status, test counts, artifact reference and exact revision including dirty diff from trusted runner.
- [x] #2 Reject stale, missing, forged, skipped or failed required checks. A self-reported pass cannot replace execution.
- [x] #3 Test identical revision with changed working files, clean pass and explicit inapplicability. Redact sensitive output.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added trusted check binding in src/completion.ts: CompletionRevision and CompletionCheck contract, bindRequiredChecks. Required check IDs come from trusted project rules; rejects missing, duplicate, untrusted/self-report, skipped, failed, stale head/tree/dirty-diff results, missing exit status or SHA-256 artifact digest. Only explicitly allowed inapplicable checks may return not_applicable with a reason. Bound output omits stdout/stderr to avoid leaking sensitive output. Files: src/completion.ts, test/completion-evidence.test.mjs. Commands: npm run build; node --test test/completion-evidence.test.mjs test/completion.test.mjs. Result: 5/5 passed. Limitation: integration with a real trusted runner is not yet wired; this enforces the input contract only.

Second Judge gate returned escalate (3/3 claims verified, review confidence below threshold). Task remains In Progress; no accepted receipt.
<!-- SECTION:NOTES:END -->
