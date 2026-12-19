---
id: JM-91
title: Polish README release-facing copy
status: Done
assignee:
  - '@codex'
created_date: '2026-12-19T17:37:52Z'
updated_date: '2026-12-19T18:06:35Z'
labels: []
milestone: m-0
dependencies: []
modified_files:
  - README.md
  - README.zh-CN.md
priority: medium
type: docs
ordinal: 107000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Tighten the English and Simplified Chinese README Features lists into short, benefit-first, scannable copy using direct-response-copy and copy-chief. Remove the internal benchmark bullet, move optional trajectory evaluation and guard reports below the main feature list, keep benchmark links, and preserve the release/website audit findings.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both README feature lists use concise benefit-first bullets with neither the internal benchmark/scorecard bullet nor the long trajectory bullet in the main list.
- [x] #2 Optional trajectory evaluation and guard reports appears below each main feature list with the technical details preserved.
- [x] #3 Benchmark evidence remains linked, release coverage findings remain recorded, and no website changes are required.
- [x] #4 Deterministic checks pass: details tags are balanced, new copy has no em dashes, and git diff --check is clean.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Checked release files against the 21 completed tasks. v0.18.0 covers JM-80, JM-82.1, and JM-84; v0.19.0 covers JM-86, JM-87, and JM-88; v0.20.0 covers the OpenCode Task Guard umbrella (JM-89 and closed subtasks) plus Codex Task Guard. Removed the internal benchmark/scorecard bullet from the Features list. Applied direct-response-copy and copy-chief to rewrite the Features list in both README languages as eight short, benefit-first bullets, then moved trajectory evaluation and guard reports into a collapsed Optional block below each list. Preserved benchmark links, factual limits, and technical trajectory details. Live website returned HTTP 200 with the current title; no website change needed.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: @boss
created: 2026-12-19T18:06:35Z

---

User reviewed the revised copy and approved shipping it on 2026-12-20.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Rewrote the English and Simplified Chinese README Features lists into eight concise, benefit-first bullets using direct-response-copy and copy-chief. Removed the internal benchmark bullet and moved optional trajectory evaluation and guard reports into a collapsed block below each list. Preserved benchmark links, release coverage findings, and technical trajectory details; no website changes were needed. PR #22 CI passed and checks were clean.
<!-- SECTION:FINAL_SUMMARY:END -->
