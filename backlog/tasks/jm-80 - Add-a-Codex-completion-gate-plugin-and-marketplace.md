---
id: JM-80
title: Add a Codex completion gate plugin and marketplace
status: Done
assignee:
  - '@codex'
created_date: '2026-12-17T15:16:14Z'
updated_date: '2026-12-19T17:23:46Z'
labels:
  - codex
  - gate
  - plugin
dependencies: []
modified_files:
  - .agents/plugins/marketplace.json
  - plugins/secondjudge/plugin.json
  - plugins/secondjudge/.codex-plugin/plugin.json
  - plugins/secondjudge/hooks/hooks.json
  - plugins/secondjudge/scripts/gate.mjs
  - plugins/secondjudge/README.md
  - plugins/secondjudge/skills/secondjudge/SKILL.md
  - plugins/secondjudge/skills/secondjudge/reference/agent-policy.md
  - plugins/secondjudge/skills/secondjudge/reference/tools.md
  - docs/install/codex.md
  - docs/install/README.md
  - README.md
  - test/codex-gate.test.mjs
  - package.json
  - CHANGELOG.md
priority: high
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add a Codex plugin under plugins/secondjudge that ports the OpenCode Second Judge completion gate to Codex hooks: block Backlog Done transitions without an accepted gate receipt, inject the DoD gate item after backlog init, track unjudged edits, remind on UserPromptSubmit and Stop, and write audit JSONL. Publish it through .agents/plugins/marketplace.json so new users can install with codex plugin marketplace add and codex plugin add without adding a second MCP registration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Codex plugin manifest and hooks.json register PreToolUse, PostToolUse, Stop, and UserPromptSubmit command hooks
- [x] #2 PreToolUse denies backlog task edit Done without an accepted receipt and allows it with one
- [x] #3 PostToolUse tracks dirty/judged session state and injects the DoD gate item after backlog init
- [x] #4 UserPromptSubmit reminds when unjudged edits exist; Stop is advisory by default and blocks only with SECONDJUDGE_GATE_STRICT=1 unless stop_hook_active
- [x] #5 Audit JSONL records judge calls, blocked transitions, and session outcomes; the plugin bundles no MCP server
- [x] #6 Marketplace manifest and docs explain install, hook trust, and the single MCP registration rule
- [x] #7 Offline tests pass plus npm run build, npm run typecheck, and npm test
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Rehydrate and claim JM-80 in the task worktree. 2. Add shared gate logic and Codex hook entry scripts under plugins/secondjudge. 3. Add plugin.json, hooks.json, skills copy/wiring, and .agents/plugins/marketplace.json. 4. Add offline tests for PreToolUse, PostToolUse, Stop, UserPromptSubmit, audit, and manifest wiring. 5. Document install and trust steps; run build, typecheck, full tests, and smoke the built manifests.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Backlog cleanup audit (2026-12-19): Confirmed complete on main and shipped. The Codex plugin manifests/hooks, marketplace manifest, docs, and offline tests are present; the current full suite passes 527/527 plus build/typecheck. Earlier workflow did not record an accepted gate receipt; owner explicitly directed that completed backlog items be marked Done on 2026-12-19. No auto-accept is claimed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed and shipped the Codex completion-gate plugin and repository marketplace: PreToolUse blocks unjudged Backlog Done transitions, PostToolUse tracks dirty/judged state and injects DoD, UserPromptSubmit reminds, Stop is advisory unless strict mode is set, and JSONL audit is recorded without bundling an MCP server. Manifests, docs, marketplace wiring, and Codex gate tests pass; current main build/typecheck/tests are green (527/527). Released in v0.18.0 and carried forward in v0.19.0/v0.20.0.
<!-- SECTION:FINAL_SUMMARY:END -->
