---
id: JM-112
title: Run opt-in completion policy local Codex and OpenCode pilot
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T07:14:49Z'
updated_date: '2026-12-26T16:13:08Z'
field_updated_at:
  status: '2026-12-26T16:13:08.073Z'
  assignee: '2026-12-26T07:15:12.087Z'
  content: '2026-12-26T16:13:08.073Z'
labels: []
milestone: m-10 - v0.21.0---trusted-completion-runner
dependencies: []
ordinal: 127000
workflow_history:
  - at: '2026-12-26T07:14:52Z'
    status: To Do
  - at: '2026-12-26T07:15:12Z'
    from: To Do
    status: In Progress
  - at: '2026-12-26T08:54:08Z'
    checked: {ac: [1, 2, 3, 4, 5]}
  - at: '2026-12-26T16:13:08Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Run the opt-in CLI completion policy through real non-interactive Codex and OpenCode sessions against disposable test repositories. Capture runner decisions and client audit records without changing installed plugins, then analyze false holds, false approvals, retries, malformed model answers and escalated review concerns before any rollout.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Pilot harness creates disposable repos, owner policies, audit capture and runs real Codex and OpenCode sessions without modifying installed plugins or config.
- [x] #2 Both clients invoke the opt-in runner; audit analysis separates deterministic passes/failures, model-backed decisions, cache reuse, retry limits and malformed/unavailable model responses.
- [x] #3 Report records exact commands, decisions, audit evidence and any false hold, false approval, retry or malformed-answer finding with concrete next corrections.
- [x] #4 Escalated JM-111 review concerns are rechecked against the pilot evidence and recorded with remaining limitations.
- [x] #5 Build, typecheck and focused pilot/completion tests pass; strict gate remains authoritative and no plugin activation or rollout occurs.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
JM-112 pilot and report complete on task-JM-112 (latest commit 40dd60f). Final live pilots: Codex sj-pilot-codex-4 and OpenCode sj-pilot-opencode-2 each made 3 runner calls: approve good revision, cached approve without another model call, block bad guide revision via semantic criterion; deterministic checks 3/3 pass, model calls 2, cached reuses 1, retries 0, malformed/unavailable 0, findings none. Report: docs/COMPLETION-PILOT.md. Build/typecheck pass; completion+pilot tests 50/50; full npm test 568/572 with 4 unrelated pinned ClassEval dataset hash failures. Fixed pilot-discovered integer-only score parsing, missing cached model review in reports, and harness session/path/audit issues. secondjudge_gate on full task diff returned escalate (6 claims verified, 1 needs_review, 0 contradicted; code review safe_to_apply below review, per-file concerns remain on harness correctness, runner test gap/blast radius, and docs). Task intentionally left In Progress; no operator override used. Next: targeted review/coverage of scripts/completion-pilot.mjs and src/completion-runner.ts, then rerun gate for auto-accept.

Follow-up review coverage added in commit 97c2139. Added injectable runPilot with tests for fake-client end-to-end artifacts and OpenCode session filtering, SIGTERM/ETIMEDOUT timeout with missing runner calls finding, and CLI help/missing args/unsupported client/existing out dir. Stored model reviews are now field-validated via Zod; tests cover corrupted cached report fallback without new model call, semantic confidence cap, and out-of-range score/confidence. Verification: build and typecheck pass; completion+pilot group 53/53; pilot tests 12/12; full npm test 568/572 with the same 4 unrelated ClassEval dataset hash failures. Reran secondjudge_gate on every file against base 42e6a6f: all 6 factual claims verified (0 contradicted/unsupported/needs_review), but per-file code review still escalated (composite 0.814, safe_to_apply 0.42) on docs correctness, harness correctness, and runner blast radius/limits. Remaining concerns are reviewer confidence and broad core-file impact, not contradicted claims or failing tests. AC 1-5 are evidenced and checked; task remains In Progress with no operator override pending an auto-accept gate.

Narrowing follow-up in commit 417495b. Split pure pilot audit functions into scripts/completion-pilot-analysis.mjs (140 lines) so scripts/completion-pilot.mjs (201 lines) contains only orchestration; split cached model-review validation into src/completion-model-review-cache.ts (37 lines) imported by src/completion-runner.ts; split docs/COMPLETION-PILOT.md into the concise report and docs/COMPLETION-PILOT-EVIDENCE.md annex. Build/typecheck pass; completion+pilot group 53/53; pilot 12/12; full npm test 568/572 with same 4 unrelated ClassEval hash failures. Reran secondjudge_gate on all nine changed files against base 42e6a6f: all 6 factual claims verified (0 contradicted/unsupported/needs_review), but per-file code review escalated on every file (composite 0.812, safe_to_apply 0.35), with low reviewer confidence on harness correctness, runner/cache blast radius, and doc correctness/spec match. Refactoring did not resolve reviewer confidence. Task remains In Progress; no operator override. Next step needs a human reviewer or owner decision: either review the exact diff and accept it, or authorize a completion override; further code churn to chase gate scores is not justified.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Controlled Codex and OpenCode completion pilot harness, evidence and tests shipped in v0.21.0; all 5 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
