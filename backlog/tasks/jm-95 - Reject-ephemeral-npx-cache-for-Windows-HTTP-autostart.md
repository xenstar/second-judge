---
id: JM-95
title: Reject ephemeral npx cache for Windows HTTP autostart
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-23T09:24:18Z'
updated_date: '2026-12-23T13:44:22Z'
field_updated_at:
  content: '2026-12-23T13:44:22.023Z'
  status: '2026-12-23T13:44:22.023Z'
labels: []
dependencies: []
modified_files:
  - src/connect.ts
  - test/connect.test.mjs
  - docs/install/README.md
  - CHANGELOG.md
priority: high
type: bug
ordinal: 111000
workflow_history:
  - at: '2026-12-23T09:24:20Z'
    status: In Progress
  - at: '2026-12-23T09:29:15Z'
    checked: {ac: [1, 2, 3, 4]}
  - at: '2026-12-23T13:44:22Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The Windows HTTP connect flow delegates to the packaged installer, which records packageRoot/dist/index.js as the scheduled task EntryPath. src/connect.ts refuses ephemeral _npx paths only for stdio, so running npx -y secondjudge-mcp@latest connect codex --transport http --start would store a cache path that can disappear after reboot. Reject an ephemeral npx package/installer path for the HTTP transport before inspecting or changing Codex config, matching the existing stdio guard.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 connect codex --transport http exits 1 with global-install guidance when the package/installer path is under an ephemeral _npx cache, before inspecting Codex or invoking PowerShell.
- [x] #2 Existing canonical HTTP and stdio connect behavior remains unchanged for stable package paths.
- [x] #3 Docs note that HTTP autostart requires a global install and refuses ephemeral npx cache paths.
- [x] #4 Automated test covers the HTTP npx-cache refusal; npm run build, npm run typecheck, and npm test pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented in task-JM-95: HTTP transport now rejects an ephemeral _npx packageRoot/installer path before inspecting Codex or invoking PowerShell, with global-install rerun guidance. Existing stdio refusal preserved and installer path reused. Docs and CHANGELOG updated. Verified: npm run build and npm run typecheck pass; focused connect+autostart tests 12/12; full npm test 529/529 after normalizing CRLF on the fresh-worktree ClassEval dataset file (known pre-existing fresh-worktree hash issue; dataset not committed). PR #26 opened against main: https://github.com/xenstar/second-judge/pull/26 (left open and unmerged for user testing).

Released in v0.20.1. PR #26 merged to main at 07bba90; release PR #27 merged at 257d65a; tag v0.20.1 pushed; GitHub release https://github.com/xenstar/second-judge/releases/tag/v0.20.1; npm secondjudge-mcp@0.20.1 is latest. Verification: npm run build, npm run typecheck, npm test 529/529; GitHub CI test passed on PR #26, PR #27, and main merge 257d65a. Owner directed merge and release on 2026-12-23 after acceptance criteria were checked; earlier automated patch review verified 4/4 claims but escalated on test-gap confidence without contradictions, and the owner waived auto-accept closure by directing shipment.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Windows HTTP autostart now refuses ephemeral npx cache paths and requires a stable global install. Released in v0.20.1; PR #26 merged and npm/GitHub release published.
<!-- SECTION:FINAL_SUMMARY:END -->
