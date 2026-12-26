---
id: JM-114
title: Add opt-in shadow evaluation logs for Codex and OpenCode
status: In Progress
assignee:
  - '@assistant'
created_date: '2026-12-26T10:21:37Z'
updated_date: '2026-12-26T10:21:48Z'
field_updated_at:
  status: '2026-12-26T10:21:48.864Z'
  assignee: '2026-12-26T10:21:48.864Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Run the advisory completion runner alongside normal strict-gate usage without changing enforcement. Add a detached opt-in hook trigger in both clients, write sanitized candidate outcome and comparison records into the existing private audit logs, and provide a report and human feedback command for the bounded evaluation window.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 completion shadow runs the advisory runner for a repo with an owner policy, writes a sanitized shadow_result comparison record to the selected audit JSONL, and handles missing policy or errors without affecting enforcement.
- [ ] #2 Both Codex and OpenCode hooks launch shadow evaluation asynchronously after a strict gate result only when explicitly opted in; hooks never wait for or act on the candidate result and stay unchanged when disabled.
- [ ] #3 shadow-report summarizes decisions, model calls, cache reuse, retries, malformed/unavailable reviews, disagreements, likely recoveries and human feedback such as false approvals or false holds.
- [ ] #4 Tests cover shadow records, report analysis, feedback, CLI behavior, both client opt-in launch/no-launch paths; build, typecheck and completion tests pass.
<!-- AC:END -->
