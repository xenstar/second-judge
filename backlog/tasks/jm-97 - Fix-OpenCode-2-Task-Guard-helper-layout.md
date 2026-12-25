---
id: JM-97
title: Fix OpenCode 2 Task Guard helper layout
status: Done
assignee:
  - '@codex'
created_date: '2026-12-24T12:52:28Z'
updated_date: '2026-12-25T13:27:29Z'
field_updated_at:
  status: '2026-12-25T13:27:29.000Z'
  content: '2026-12-25T13:27:29.000Z'
labels:
  - opencode
  - task-guard
  - bug
milestone: m-0
dependencies: []
modified_files:
  - examples/opencode-gate/secondjudge-gate.js
  - examples/opencode-gate/secondjudge/task-guard.js
  - examples/opencode-gate/secondjudge/task-guard-decision.js
  - examples/opencode-gate/README.md
  - docs/install/opencode.md
  - test/opencode-gate.test.mjs
  - test/task-guard.test.mjs
  - test/task-guard-recovery.test.mjs
  - test/codex-task-guard.test.mjs
  - CHANGELOG.md
priority: high
type: bug
ordinal: 113000
workflow_history:
  - at: '2026-12-24T12:52:28Z'
    status: In Progress
  - at: '2026-12-25T13:27:29Z'
    checked: {ac: [4]}
  - at: '2026-12-25T13:27:29Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
OpenCode 2 scans direct JavaScript files in the plugins directory as plugins. The Task Guard helpers were installed beside `secondjudge-gate.js`, so OpenCode tried to load the helpers as standalone plugins and the gate could not reliably load. The working local install places both helpers in a dedicated `plugins/secondjudge` subdirectory and loads them from there.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `examples/opencode-gate/secondjudge-gate.js` loads both Task Guard helpers from the `examples/opencode-gate/secondjudge/` subdirectory.
- [x] #2 OpenCode install documentation tells users to create the `plugins/secondjudge/` subdirectory, copy both helpers there, and keep helper files out of the plugins root.
- [x] #3 Regression coverage proves the installed subdirectory layout loads and does not require top-level helper modules.
- [x] #4 Focused Task Guard tests, build, and typecheck pass; CI or a normal non-sandbox run confirms the full suite.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Update the gate helper imports and installation guidance to use `plugins/secondjudge/`. Adjust the hot-reload and layout tests to copy the documented install structure and assert that the helper subdirectory stays out of OpenCode's top-level plugin scan. Run focused tests, build, typecheck, and the full test suite before opening the PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Moved `task-guard.js` and `task-guard-decision.js` into `examples/opencode-gate/secondjudge/`, updated the gate imports, install docs, README commands, and all repository test references. The hot-reload test now installs the gate in a temporary plugins root with helpers nested under `secondjudge/` and asserts that `secondjudge-gate.js` is the only top-level JavaScript plugin.

Verification: focused OpenCode, Task Guard, and Codex parity suites pass 34/34; `npm run build` and `npm run typecheck` pass; the two sandbox-sensitive test files reran outside the sandbox and pass 24/24. The in-sandbox full suite reported only the four known fresh-Windows-worktree ClassEval dataset SHA-256 failures.

Operator override: user explicitly authorized completion. Release verification (2026-12-25): PR #31 was rebased onto main and merged at ada5e697f00322f6a09bfee4aef9dc5e92cfffad; release PR #37 merged at be4c2ea90f1307967c5d4d3cdd9371bf8ee4ab5d; GitHub release https://github.com/xenstar/second-judge/releases/tag/v0.20.4 is live and points to be4c2ea90f1307967c5d4d3cdd9371bf8ee4ab5d; npm secondjudge-mcp@0.20.4 was published and registry-verified with version=0.20.4, dist-tags.latest=0.20.4, gitHead=be4c2ea90f1307967c5d4d3cdd9371bf8ee4ab5d. Release checks: build passed, typecheck passed, focused OpenCode/Task Guard/Codex parity suites passed 36/36, full npm test passed 531/531 outside sandbox with the unchanged LF ClassEval fixture, npm pack --dry-run produced 114 entries with no private paths, both release PR CI runs passed, and PR #31 post-merge main CI passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shipped in v0.20.4: moved the OpenCode Task Guard helpers under examples/opencode-gate/secondjudge/ for packaging and plugins/secondjudge/ for installation, updated the gate imports, docs, and regression tests, and prevented OpenCode 2 from loading the helpers as standalone plugins.
<!-- SECTION:FINAL_SUMMARY:END -->
