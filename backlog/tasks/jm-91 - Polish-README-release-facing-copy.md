---
id: JM-91
title: Polish README release-facing copy
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-19T17:37:52Z'
updated_date: '2026-12-19T17:41:22Z'
labels: []
milestone: m-0
dependencies: []
modified_files:
  - README.md
priority: medium
type: docs
ordinal: 107000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Remove the internal benchmark/scorecard bullet from the English README feature list so the public README stays clear and concise; keep benchmark evidence linked elsewhere and verify release files and website for consistency.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 English README features list contains no internal benchmark/scorecard bullet.
- [x] #2 Benchmark evidence remains linked from the README outside the features list.
- [x] #3 Release notes and website are verified and findings are reported without unnecessary redesign.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Checked release files against the 21 completed tasks. v0.18.0 covers JM-80, JM-82.1, and JM-84; v0.19.0 covers JM-86, JM-87, and JM-88; v0.20.0 covers the OpenCode Task Guard umbrella (JM-89 and closed subtasks) plus Codex Task Guard. Removed only the internal benchmark/scorecard bullet from the English README features list; the outcome-benchmark paragraph and benchmark links remain intact. Verified the published website returns HTTP 200 with the current title and needs no churn.
<!-- SECTION:NOTES:END -->
