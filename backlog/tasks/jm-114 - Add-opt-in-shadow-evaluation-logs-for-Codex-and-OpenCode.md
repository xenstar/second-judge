---
id: JM-114
title: Add opt-in shadow evaluation logs for Codex and OpenCode
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T10:21:37Z'
updated_date: '2026-12-26T16:18:59Z'
field_updated_at:
  status: '2026-12-26T16:18:59.316Z'
  assignee: '2026-12-26T10:21:48.864Z'
  content: '2026-12-26T16:18:59.316Z'
labels: []
milestone: m-10 - v0.21.0---trusted-completion-runner
dependencies: []
ordinal: 129000
workflow_history:
  - at: '2026-12-26T10:21:41Z'
    status: To Do
  - at: '2026-12-26T10:21:48Z'
    from: To Do
    status: In Progress
  - at: '2026-12-26T10:57:49Z'
    checked: {ac: [1, 2, 3, 4]}
  - at: '2026-12-26T16:18:59Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Run the advisory completion runner alongside normal strict-gate usage without changing enforcement. Add a detached opt-in hook trigger in both clients, write sanitized candidate outcome and comparison records into the existing private audit logs, and provide a report and human feedback command for the bounded evaluation window.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 completion shadow runs the advisory runner for a repo with an owner policy, writes a sanitized shadow_result comparison record to the selected audit JSONL, and handles missing policy or errors without affecting enforcement.
- [x] #2 Both Codex and OpenCode hooks launch shadow evaluation asynchronously after a strict gate result only when explicitly opted in; hooks never wait for or act on the candidate result and stay unchanged when disabled.
- [x] #3 shadow-report summarizes decisions, model calls, cache reuse, retries, malformed/unavailable reviews, disagreements, likely recoveries and human feedback such as false approvals or false holds.
- [x] #4 Tests cover shadow records, report analysis, feedback, CLI behavior, both client opt-in launch/no-launch paths; build, typecheck and completion tests pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added completion shadow, shadow-report and shadow-feedback CLI commands; sanitized shadow_result/shadow_error/shadow_feedback records; detached opt-in launch after gate results in Codex and OpenCode hooks; report covers decisions, model calls, cache reuse, retry evaluations, malformed/unavailable responses, disagreements, likely recoveries, false approvals/holds, later approvals and human feedback. Added completion-shadow-eval and completion-shadow-hooks tests plus docs, including adopt/refine/pause review choices.

Verification (2026-12-26): npm run build exit 0; npm run typecheck exit 0; shadow tests 8/8 pass; completion tests 63/63 pass; earlier full npm test 589/593 with four pre-existing ClassEval dataset SHA-256 mismatches outside this change. PR #39 merged as 986e10f. Final strict secondjudge_gate returned escalate (0 contradicted, 4 verified, 2 unsupported, 3 needs review; composite 0.84, safe_to_apply 0.35), so the task remains In Progress, acceptance criteria are not ticked, no operator override was used, and no candidate enforcement or release was activated.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Opt-in shadow evaluation, shadow-report and shadow-feedback shipped in v0.21.0 (PR #39/#40). Build, typecheck, 8/8 shadow tests and 63/63 completion tests passed; local hooks installed and isolated smoke verified. Final strict gate escalated, so closed with owner-authorized operator override. Live shadow runs require an owner policy per repository.
<!-- SECTION:FINAL_SUMMARY:END -->
