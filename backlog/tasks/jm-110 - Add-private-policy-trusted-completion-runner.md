---
id: JM-110
title: Add private-policy trusted completion runner
status: In Progress
assignee:
  - '@assistant'
created_date: '2026-12-26T06:35:05Z'
updated_date: '2026-12-26T06:35:20Z'
field_updated_at:
  status: '2026-12-26T06:35:20.787Z'
  assignee: '2026-12-26T06:35:20.787Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build opt-in CLI runner from the v0.21.0 candidate policy. Read an owner-authored private policy, snapshot the exact repo state, run configured checks itself, evaluate candidate completion, persist deduplication/retry ledger, and return concrete corrections. Strict gate stays authoritative; no MCP or hook activation, no publish.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 completion init validates an owner policy and stores it under the private completion home, keyed by repo, and refuses to overwrite without force.
- [ ] #2 completion check independently snapshots the repo revision/diff, runs all configured checks, rechecks that state did not change during checks, and refuses stale or missing evidence.
- [ ] #3 Candidate output includes per-check/criterion outcomes, structured next actions for every blocker, retry cap/dedup status, and explicitly preserves strict as authority.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record changed files, commands, results and limitations for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt before Done; otherwise leave In Progress.
<!-- DOD:END -->
