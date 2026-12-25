---
id: JM-97
title: Fix OpenCode 2 Task Guard helper layout
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-24T12:52:28Z'
updated_date: '2026-12-24T13:04:56Z'
field_updated_at:
  status: '2026-12-24T13:04:56.000Z'
  content: '2026-12-24T13:04:56.000Z'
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
- [ ] #4 Focused Task Guard tests, build, and typecheck pass; CI or a normal non-sandbox run confirms the full suite.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Update the gate helper imports and installation guidance to use `plugins/secondjudge/`. Adjust the hot-reload and layout tests to copy the documented install structure and assert that the helper subdirectory stays out of OpenCode's top-level plugin scan. Run focused tests, build, typecheck, and the full test suite before opening the PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Moved `task-guard.js` and `task-guard-decision.js` into `examples/opencode-gate/secondjudge/`, updated the gate imports, install docs, README commands, and all repository test references. The hot-reload test now installs the gate in a temporary plugins root with helpers nested under `secondjudge/` and asserts that `secondjudge-gate.js` is the only top-level JavaScript plugin.

Verification: focused OpenCode, Task Guard, and Codex parity suites pass 34/34; `npm run build` and `npm run typecheck` pass; the two sandbox-sensitive test files reran outside the sandbox and pass 24/24. The in-sandbox full suite reported only the four known fresh-Windows-worktree ClassEval dataset SHA-256 failures.
<!-- SECTION:NOTES:END -->
