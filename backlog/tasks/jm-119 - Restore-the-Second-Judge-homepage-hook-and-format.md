---
id: JM-119
title: Restore the Second Judge homepage hook and format
status: In Progress
assignee:
  - '@Codex'
created_date: '2026-12-27T06:02:50Z'
updated_date: '2026-12-27T06:35:10Z'
field_updated_at:
  content: '2026-12-27T06:35:10.081Z'
labels: []
dependencies: []
references:
  - https://github.com/xenstar/second-judge/pull/49
modified_files:
  - docs/index.html
priority: high
type: docs
ordinal: 132000
workflow_history:
  - at: '2026-12-27T06:02:54Z'
    status: In Progress
  - at: '2026-12-27T06:24:14Z'
    checked: {ac: [1, 2]}
  - at: '2026-12-27T06:30:47Z'
    checked: {ac: [1]}
  - at: '2026-12-27T06:35:10Z'
    checked: {ac: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Owner feedback after JM-116 went live: the homepage format changed and the hero hook became weaker. Restore the pre-JM-116 homepage structure and headline from 071c987^:docs/index.html, keeping the README unchanged and preserving the v0.21.0 completion-pilot link in a non-intrusive spot.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/index.html restores the pre-JM-116 hero hook "Your coding agent says fixed. See what the tests actually prove." and the previous page flow
- [x] #2 The v0.21.0 completion-pilot link remains discoverable on the homepage without changing the old main story
- [x] #3 README.md and other product files remain unchanged; homepage structure checks, available tests, and PR CI pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Restored docs/index.html to the pre-JM-116 homepage from commit 071c987^ while preserving the v0.21.0 completion-pilot report as a quiet secondary link beside the existing homework action. Deterministic comparison: git diff 071c987^ -- docs/index.html is exactly 14 insertions and zero deletions, containing only the pilot-link CSS and anchor; README.md and product/runtime files are unchanged. Verification: git diff --check passed; HTMLParser structure checks passed 7/7 (hero hook, Models before Example before Homework before Install, pilot link, safe external-link attributes, old weak headline absent); npm ci, npm run build, and npm run typecheck passed. Full npm test outside the sandbox passed 591/595; the only four failures are the known Windows CRLF ClassEval dataset-hash mismatches also recorded on JM-116. Local browser preview was blocked by the browser URL policy for file URLs, so no rendered screenshot was claimed. PR CI will provide the final repository check.

GitHub Actions required test check passed on PR #49.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Restored the pre-JM-116 homepage headline, copy, model placement, homework panel, install flow, tools flow, and selector script in docs/index.html. Kept the v0.21.0 completion-pilot report as a quiet secondary homework link. README.md and product/runtime files remain unchanged. PR #49 passed GitHub Actions CI; the local full suite passed 591/595 with only the four known Windows CRLF ClassEval hash failures.
<!-- SECTION:FINAL_SUMMARY:END -->
