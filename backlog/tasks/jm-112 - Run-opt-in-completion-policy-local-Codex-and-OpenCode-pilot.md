---
id: JM-112
title: Run opt-in completion policy local Codex and OpenCode pilot
status: In Progress
assignee:
  - '@assistant'
created_date: '2026-12-26T07:14:49Z'
updated_date: '2026-12-26T07:15:12Z'
field_updated_at:
  status: '2026-12-26T07:15:12.087Z'
  assignee: '2026-12-26T07:15:12.087Z'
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
