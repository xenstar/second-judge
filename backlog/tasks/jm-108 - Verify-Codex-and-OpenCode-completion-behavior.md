---
id: JM-108
title: Verify Codex and OpenCode completion behavior
status: To Do
assignee: []
created_date: '2026-12-26T06:00:44Z'
updated_date: '2026-12-26T06:02:02Z'
field_updated_at:
  content: '2026-12-26T06:02:02.347Z'
labels: []
milestone: m-9
dependencies:
  - JM-107
priority: high
ordinal: 123000
workflow_history:
  - at: '2026-12-26T06:00:47Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 9 of 10. Extend test/codex-gate.test.mjs and test/opencode-gate.test.mjs with the same fixtures. Check actual hook decisions and receipts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Both clients agree on passing, blocked, malformed, wrapped and stale results. Text mentions and summary counts alone never qualify.
- [ ] #2 Shadow output cannot close a task. Enhanced Verification still requires signed approval. Never generate an operator override.
- [ ] #3 Provide reproducible offline integration results for both clients and document any untested live paths.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
