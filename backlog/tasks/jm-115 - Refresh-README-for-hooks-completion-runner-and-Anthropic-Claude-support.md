---
id: JM-115
title: Refresh README for hooks, completion runner, and Anthropic/Claude support
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T14:58:41Z'
updated_date: '2026-12-26T16:19:08Z'
field_updated_at:
  content: '2026-12-26T16:19:08.054Z'
  status: '2026-12-26T16:19:08.054Z'
labels:
  - docs
dependencies: []
type: docs
ordinal: 130000
workflow_history:
  - at: '2026-12-26T14:58:45Z'
    status: In Progress
  - at: '2026-12-26T15:00:54Z'
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T15:01:48Z'
    unchecked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:19:08Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The root README omitted newer capabilities added through v0.21.0, including Anthropic Messages and Claude Code support, hook gates, native Codex/OpenCode plugins, the trusted completion runner and shadow evaluation, and Enhanced Verification.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 README.md documents Claude/Anthropic support, hook gates and native plugins, completion runner and shadow evaluation, Enhanced Verification, gate preflight, and Codex connect/update workflows with working links.
- [x] #2 README.zh-CN.md is updated to match the new README sections.
- [x] #3 Markdown links and anchors resolve and the documentation diff passes whitespace and repository checks.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Expanded README.md with a new 'Beyond the 13 tools' section documenting hook gates and native Codex/OpenCode plugins, trusted completion runner and shadow evaluation, Anthropic Messages and Claude Code transcript/Stop-hook/PreToolUse support, Enhanced Verification and gate preflight, plus Codex connect and optional feature switches; synchronized README.zh-CN.md. Static checks passed: 0 missing local file links, 0 unresolved same-file anchors, 0 malformed table rows, cross-file trajectory anchor resolved, git diff --check exit 0. Final secondjudge_gate on the docs patch returned escalate rather than auto-accept (review composite 0.819, safe_to_apply 0.84, blast-radius confidence 0; verification found 2 verified, 1 unsupported, 0 contradicted). Task remains In Progress with acceptance criteria unchecked pending review; no operator override was used.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
README.md and README.zh-CN.md expanded and merged in PR #42 at 36d8a73 with CI passing and 0 missing links, anchors, table or whitespace errors. Final strict gate escalated, so closed with owner-authorized operator override. The owner rejected wording is superseded by JM-116 Copy Chief rewrite.
<!-- SECTION:FINAL_SUMMARY:END -->
