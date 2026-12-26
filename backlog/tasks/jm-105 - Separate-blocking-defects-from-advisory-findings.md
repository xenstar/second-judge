---
id: JM-105
title: Separate blocking defects from advisory findings
status: To Do
assignee: []
created_date: '2026-12-26T06:00:33Z'
updated_date: '2026-12-26T06:01:57Z'
field_updated_at:
  content: '2026-12-26T06:01:57.464Z'
labels: []
milestone: m-9
dependencies:
  - JM-104
priority: high
ordinal: 120000
workflow_history:
  - at: '2026-12-26T06:00:35Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 6 of 10. Add a pure candidate policy alongside strict scoring in src/lib.ts. Leave strict behavior and secondjudge_decide unchanged.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Low risk requires complete current evidence and no material concerns. Moderate risk also requires focused review. Preserve strict review and required authorizations for higher risk.
- [ ] #2 Paired tests show harmless scope uncertainty can be advisory while uncertain correctness, unmet requirements and unsafe changes block.
- [ ] #3 Return reasons and next actions. Missing signals, invalid results and material uncertainty never produce approval. No global threshold reduction.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
