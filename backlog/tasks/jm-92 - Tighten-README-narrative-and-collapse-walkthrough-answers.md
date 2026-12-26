---
id: JM-92
title: Tighten README narrative and collapse walkthrough answers
status: Done
assignee: []
created_date: '2026-12-19T18:13:54Z'
updated_date: '2026-12-26T16:09:55Z'
field_updated_at:
  content: '2026-12-26T16:09:55.750Z'
  status: '2026-12-26T16:09:55.750Z'
labels: []
dependencies: []
modified_files:
  - README.md
  - README.zh-CN.md
priority: medium
ordinal: 108000
workflow_history:
  - at: '2026-12-26T16:09:55Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use direct-response-copy and copy-chief to shorten the English and Simplified Chinese README Problem and Solution sections, keep the detailed paired benchmark behind a collapsible proof block, and make every Quick Start answer and FAQ answer collapsed behind a question-style summary. Preserve product facts, links, commands, and native-language quality.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Problem and Solution are visibly shorter in both README languages, with the core tension, mechanism, outcome, and performance facts preserved.
- [x] #2 The detailed paired outcome benchmark remains available in a collapsed proof block below the Solution copy.
- [x] #3 Every Quick Start step and FAQ answer is collapsed by default behind a clear question or action summary.
- [x] #4 All commands, links, JSON, tables, technical limits, and Chinese content remain intact; Markdown tags balance and deterministic checks pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Applied direct-response-copy and copy-chief. English Problem copy dropped from 160 to 84 words; visible English Solution copy dropped from 258 to 144 words, with the full paired outcome benchmark and limits preserved in a collapsed proof block. The Chinese README mirrors the shorter narrative, adds the same collapsed benchmark proof, and received a native-language tightening pass. Quick Start now has five collapsed question summaries; the inner duplicate toggles were removed so one click opens each full answer, including the installer prompt, update steps, plain-language example, and ask sj routing table. FAQ now has six collapsed question summaries. Preserved commands, links, code blocks, JSON, tables, and technical limits. Checks: git diff --check clean; 17 opening and 17 closing details tags in each README; 5 Quick Start and 6 FAQ collapsibles per README; 18 balanced code fences per README; no em dashes in added README copy; installer prompt, ask sj reference rows, and npx command preserved.

First CI run passed 526 of 527 tests. The single failure was test/ask-sj.test.mjs requiring README.md to contain the literal Shortcut-colon phrase followed by ask sj in backticks. Preserved that phrase at the start of Quick Start answer 5 while keeping the collapsed question summary. Verified the phrase is present and all 16 ask sj mentions remain.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shipped README Problem and Solution tightening in both languages with collapsed proof and FAQ blocks; all 4 acceptance criteria and static checks passed. Closed with owner-authorized operator override because the strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
