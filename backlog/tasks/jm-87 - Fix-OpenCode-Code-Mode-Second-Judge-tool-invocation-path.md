---
id: JM-87
title: Fix OpenCode Code Mode Second Judge tool invocation path
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-18T09:11:22Z'
updated_date: '2026-12-19T17:23:48Z'
labels: []
dependencies: []
modified_files:
  - examples/opencode-gate/secondjudge-gate.js
  - test/opencode-gate.test.mjs
  - examples/opencode-gate/README.md
  - docs/install/opencode.md
  - docs/install/README.md
  - skills/secondjudge/SKILL.md
  - skills/secondjudge/reference/tools.md
  - plugins/secondjudge/skills/secondjudge/SKILL.md
  - plugins/secondjudge/skills/secondjudge/reference/tools.md
priority: high
type: bug
ordinal: 86000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Agents following the Second Judge rule block and OpenCode plugin reminders called bare secondjudge_gate inside OpenCode Code Mode and received Unknown tool 'secondjudge_gate' because MCP tools live at tools.secondjudge.<name>. Update the OpenCode plugin reminder and denial texts, shipped install rule and skill guidance, and the user's global OpenCode AGENTS.md to state the Code Mode namespaced invocation while keeping bare names valid where tools are exposed directly. Add regression assertions for the reminder text.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 OpenCode plugin reminders and denial text state that Code Mode invokes Second Judge tools as tools.secondjudge.<name> while preserving behavior and existing tests.
- [x] #2 Shipped install rule block and Second Judge skill/reference guidance explain the Code Mode namespaced path without invalidating bare tool names in other harnesses.
- [x] #3 The global OpenCode AGENTS.md rule includes the Code Mode namespaced invocation instruction.
- [x] #4 Regression tests assert the updated reminder/denial guidance; npm run build, npm run typecheck, and npm test pass.
- [x] #5 Installed OpenCode plugin copy matches the merged source and the fix is merged locally into main before any remote publish.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Backlog cleanup audit (2026-12-19): Confirmed complete. Commit 86b69da (PR #16) is merged on main and shipped in v0.19.0; plugin reminder/denial text, shipped rule/skill references, and regression tests contain the tools.secondjudge.<name> Code Mode path; the global OpenCode AGENTS.md contains the instruction at line 40; installed and merged OpenCode plugin files hash-match. Current main build/typecheck/full tests pass (527/527). No auto-accept receipt was recorded; owner explicitly directed completed backlog items be marked Done on 2026-12-19.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the OpenCode Code Mode invocation fix. Runtime reminders and denial text, install/skill/reference guidance, the global OpenCode AGENTS.md, and regression assertions now distinguish tools.secondjudge.<name> in Code Mode from bare names in direct-tool harnesses. The installed plugin matches merged source; merged in PR #16 and released in v0.19.0. Current full suite passes 527/527.
<!-- SECTION:FINAL_SUMMARY:END -->
