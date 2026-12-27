---
id: JM-116
title: Show what Second Judge catches on the homepage and in the README
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-26T15:53:49Z'
updated_date: '2026-12-27T05:35:22Z'
field_updated_at:
  status: '2026-12-26T16:50:51.000Z'
  content: '2026-12-27T05:35:22.011Z'
labels:
  - docs
dependencies: []
references:
  - https://github.com/xenstar/second-judge/pull/47
  - https://github.com/xenstar/second-judge/releases/tag/v0.22.0
  - https://www.npmjs.com/package/secondjudge-mcp/v/0.22.0
modified_files:
  - README.md
  - docs/index.html
priority: high
type: docs
ordinal: 131000
workflow_history:
  - at: '2026-12-26T15:53:53Z'
    status: To Do
  - at: '2026-12-26T16:50:51Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4, 5]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use JM-116-handoff.md supplied separately. Keep brand, install flows and technical reference. Scope README.md and docs/index.html. No runtime, release or package changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A first-time reader can identify the coding agent, the evidence supplied, the independent verdict and the next test from the opening example.
- [x] #2 Homepage shows one complete example before provider choices. README includes a reproducible first prompt and a link to installation.
- [x] #3 Distinguish default MCP checks, optional trajectory review and the v0.21.0 advisory runner. Link the controlled pilot and explain shadow policy requirements and strict gate authority.
- [x] #4 Keep existing anchors, language links, install snippets and copy controls working. Check mobile and desktop previews, rendered Markdown, links, whitespace and repository CI. Attach evidence to PR.
- [x] #5 Provide previews for review and keep the private handoff outside Git.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Cumulative JM-116 (commit 071c987) changed README.md and docs/index.html. This follow-up changed only README.md; docs/index.html is unchanged. After owner review, used Copy Chief to reorganize the README's `Beyond the 13 tools` section below the FAQ into a compact, link-first table with the command and integration details behind a native disclosure; the existing workflow guides remain authoritative. The section now sits between `## ❓ FAQ` (README line 392) and `## 🔒 Security and limits` (README line 488), at README line 438. The table of contents entry at README line 62 was moved to the same position and still targets `#-beyond-the-13-tools`, so the existing inbound anchors at README lines 96 and 495 remain valid. Preserved existing technical reference material, inbound Problem/Solution anchors, language links, install selector behavior, tool cards, and model cards. `npm run build`, `npm run typecheck`, and `git diff --check` pass. Full `npm test` outside the Windows sandbox passed 590/594; the only four failures are the known Windows CRLF ClassEval dataset-hash mismatch, and normalizing the same tracked file to LF reproduces the pinned SHA-256. Headless Chrome checks at 1440, 390, and 320 px found no horizontal overflow; Codex selection, guide URL, copy status, duplicate IDs, and internal anchors all passed. All README and homepage local targets resolved. The README rendered locally with the expected heading, table, disclosure, and blockquote structure. GitHub Actions `test` passed on PR #45. Desktop, mobile, rendered README, and raw browser-check previews were generated outside Git; the private handoff remains outside Git.

Shipped in secondjudge-mcp@0.22.0: PR #45 was included in release PR #47 at merge commit 6b0200c0593b737dfc9017e2c6ca5311b02565d5; tag and GitHub release v0.22.0 published; npm latest and gitHead verified against that commit; release CI and post-merge main CI passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Applied the senior developer's approved copy to the README opening, quick check, completion-runner introduction, and English homepage structure. Reorganized the optional workflow section below the FAQ so readers scan four clear use cases, open the relevant guide, or expand details only when needed. Cumulative JM-116 files: README.md and docs/index.html. The Copy Chief follow-up touched only README.md. Verified in PR #45.
<!-- SECTION:FINAL_SUMMARY:END -->
