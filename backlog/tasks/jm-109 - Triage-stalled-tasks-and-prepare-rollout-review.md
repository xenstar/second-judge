---
id: JM-109
title: Triage stalled tasks and prepare rollout review
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T06:00:48Z'
updated_date: '2026-12-26T16:12:27Z'
field_updated_at:
  status: '2026-12-26T16:12:27.129Z'
  assignee: '2026-12-26T06:31:27.612Z'
  content: '2026-12-26T16:12:27.129Z'
labels: []
milestone: m-9
dependencies:
  - JM-108
priority: medium
ordinal: 124000
workflow_history:
  - at: '2026-12-26T06:00:51Z'
    status: To Do
  - at: '2026-12-26T06:31:27Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:12:27Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 10 of 10. Build a read-only report for explicitly scoped boards. Use fixture boards for testing. Prepare an independent reviewer handoff before enabling any new policy.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Classify each open fixture as ready for recheck, missing evidence, incomplete or human review with the next concrete check.
- [x] #2 Prove no task, receipt or status changes. Historical approval alone cannot authorize closure on a different revision.
- [x] #3 Deliver replay steps, before and after metrics, unresolved cases, opt-in rollout and rollback instructions. Keep strict default pending independent verification.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added read-only triage command and fixture board with seven tasks: ready for recheck, missing evidence (stale and missing record), incomplete, human review (high risk and stale historical approval), skipped Done and a notFound ID. Triage requires explicit --ids scope, reads only, writes no tasks or receipts, and reports next concrete checks. Added docs/COMPLETION-ROLLOUT.md with replay commands, synthetic strict-vs-candidate metrics (128 cases: strict 32 auto vs candidate 40 approve; 96 strict non-auto vs 88 candidate non-approve; 0 false approvals; 44 expected disagreements on high/critical human-held cases), unresolved limitations, opt-in prerequisites, rollback, and commit handoff. Files: scripts/completion-gate.mjs, test/completion-triage.test.mjs, test/fixtures/completion/triage-board/**, docs/COMPLETION-ROLLOUT.md. Commands: npm run build; node scripts/completion-gate.mjs triage ...; node --test test/completion*.test.mjs (28/28 passed). Full npm test: 527/531 passed; four ClassEval tests fail on line-ending-sensitive dataset SHA-256 in this worktree while the same test passes in main (environmental mismatch, unrelated to changes). Limitations: synthetic labels/captures only, no live trusted runner/policy wiring/persisted ledger.

Second Judge gate returned escalate: 3/3 completion claims verified, composite 0.845, but review confidence and safe_to_apply (0.44) were below thresholds. Task remains In Progress; no accepted receipt and no operator override.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Read-only triage and rollout review handoff shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
