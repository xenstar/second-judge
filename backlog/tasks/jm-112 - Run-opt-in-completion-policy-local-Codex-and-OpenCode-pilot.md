---
id: JM-112
title: Run opt-in completion policy local Codex and OpenCode pilot
status: In Progress
assignee:
  - '@assistant'
created_date: '2026-12-26T07:14:49Z'
updated_date: '2026-12-26T08:37:56Z'
field_updated_at:
  status: '2026-12-26T07:15:12.087Z'
  assignee: '2026-12-26T07:15:12.087Z'
  content: '2026-12-26T08:37:56.143Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Run the opt-in CLI completion policy through real non-interactive Codex and OpenCode sessions against disposable test repositories. Capture runner decisions and client audit records without changing installed plugins, then analyze false holds, false approvals, retries, malformed model answers and escalated review concerns before any rollout.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Pilot harness creates disposable repos, owner policies, audit capture and runs real Codex and OpenCode sessions without modifying installed plugins or config.
- [ ] #2 Both clients invoke the opt-in runner; audit analysis separates deterministic passes/failures, model-backed decisions, cache reuse, retry limits and malformed/unavailable model responses.
- [ ] #3 Report records exact commands, decisions, audit evidence and any false hold, false approval, retry or malformed-answer finding with concrete next corrections.
- [ ] #4 Escalated JM-111 review concerns are rechecked against the pilot evidence and recorded with remaining limitations.
- [ ] #5 Build, typecheck and focused pilot/completion tests pass; strict gate remains authoritative and no plugin activation or rollout occurs.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
JM-112 pilot and report complete on task-JM-112 (latest commit 40dd60f). Final live pilots: Codex sj-pilot-codex-4 and OpenCode sj-pilot-opencode-2 each made 3 runner calls: approve good revision, cached approve without another model call, block bad guide revision via semantic criterion; deterministic checks 3/3 pass, model calls 2, cached reuses 1, retries 0, malformed/unavailable 0, findings none. Report: docs/COMPLETION-PILOT.md. Build/typecheck pass; completion+pilot tests 50/50; full npm test 568/572 with 4 unrelated pinned ClassEval dataset hash failures. Fixed pilot-discovered integer-only score parsing, missing cached model review in reports, and harness session/path/audit issues. secondjudge_gate on full task diff returned escalate (6 claims verified, 1 needs_review, 0 contradicted; code review safe_to_apply below review, per-file concerns remain on harness correctness, runner test gap/blast radius, and docs). Task intentionally left In Progress; no operator override used. Next: targeted review/coverage of scripts/completion-pilot.mjs and src/completion-runner.ts, then rerun gate for auto-accept.
<!-- SECTION:NOTES:END -->
