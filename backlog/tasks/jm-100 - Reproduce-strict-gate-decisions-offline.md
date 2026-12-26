---
id: JM-100
title: Reproduce strict gate decisions offline
status: To Do
assignee: []
created_date: '2026-12-26T06:00:08Z'
updated_date: '2026-12-26T06:01:48Z'
field_updated_at:
  content: '2026-12-26T06:01:48.822Z'
labels: []
milestone: m-9
dependencies: []
priority: high
ordinal: 115000
workflow_history:
  - at: '2026-12-26T06:00:09Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 1 of 10. Trace reviewQuestions in src/server.ts, minimum confidence in src/lib.ts and claim verification in docs/TOOLS.md. Follow https://www.anthropic.com/research/demystifying-evals-for-ai-agents and https://developers.openai.com/api/docs/guides/evaluation-best-practices for outcome checks and independent calibration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Replay synthetic results offline for auto, review, escalation and invalid input with reason codes.
- [ ] #2 Isolate passing claims plus uncertain scope, a real defect and missing tests in separate fixtures.
- [ ] #3 Count unique tasks separately from attempts, malformed calls and retries. Show independent patch and claim outcomes.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record revision, changed files, reproducible commands, expected and actual results and unresolved gaps for independent review.
- [ ] #2 Record an accepted secondjudge_gate receipt on final diff, tests and claims before Done.
<!-- DOD:END -->
