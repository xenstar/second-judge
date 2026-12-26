---
id: JM-110
title: Add private-policy trusted completion runner
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:35:05Z'
updated_date: '2026-12-26T16:12:40Z'
field_updated_at:
  status: '2026-12-26T16:12:40.231Z'
  assignee: '2026-12-26T06:35:20.787Z'
  content: '2026-12-26T16:12:40.231Z'
labels: []
milestone: m-10
dependencies: []
priority: high
ordinal: 125000
workflow_history:
  - at: '2026-12-26T06:35:08Z'
    status: To Do
  - at: '2026-12-26T06:35:20Z'
    from: To Do
    status: In Progress
  - at: '2026-12-26T06:50:42Z'
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:12:40Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build opt-in CLI runner from the v0.21.0 candidate policy. Read an owner-authored private policy, snapshot the exact repo state, run configured checks itself, evaluate candidate completion, persist deduplication/retry ledger, and return concrete corrections. Strict gate stays authoritative; no MCP or hook activation, no publish.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 completion init validates an owner policy and stores it under the private completion home, keyed by repo, and refuses to overwrite without force.
- [x] #2 completion check independently snapshots the repo revision/diff, runs all configured checks, rechecks that state did not change during checks, and refuses stale or missing evidence.
- [x] #3 Candidate output includes per-check/criterion outcomes, structured next actions for every blocker, retry cap/dedup status, and explicitly preserves strict as authority.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record changed files, commands, results and limitations for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt before Done; otherwise leave In Progress.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added opt-in trusted completion runner. New: src/completion-runner.ts (private owner policy schema/init; independent git snapshot before/after configured checks; check execution with absolute executable and minimal env; revision binding; ledger persistence; structured per-check/criterion report and concrete next actions). CLI: src/index.ts completion init|check. Shared fixes: collector.ts exports git; completion.ts retry counter now follows task/model/policy/rules until approval instead of resetting on each small code change; policy force-reinit clears old ledger. Docs: docs/COMPLETION-RUNNER.md and rollout update. Tests: test/completion-runner.test.mjs; package.json npm test now includes all 11 completion test files. Commands: npm run build; npm run typecheck; node --test test/completion-runner.test.mjs test/completion-ledger.test.mjs -> 11/11 pass; completion suite -> 35/35 pass. Full npm test after adding completion files -> 566 tests, 562 pass, 4 known ClassEval fixture SHA failures from LF/CRLF working-tree line endings (git blob unchanged; same test passes on main). Limitation: runner is deterministic/advisory only, does not perform model-based focused review or semantic criterion judgment, issues no receipts, and cannot unlock Done; strict gate remains the authority. No MCP tool or hook activation.

Second Judge gate returned escalate (4 verified, 1 unsupported, incomplete_context from large diff and low review/safety confidence). Task remains In Progress; no accepted receipt and no operator override.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Private-policy trusted completion runner shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
