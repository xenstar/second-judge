---
id: JM-86
title: Add update command and @latest install path
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-18T08:44:56Z'
updated_date: '2026-12-19T17:23:47Z'
labels: []
dependencies: []
modified_files:
  - src/update.ts
  - src/index.ts
  - src/connect.ts
  - test/update.test.mjs
  - scripts/windows/install-http-autostart.ps1
  - package.json
  - README.md
  - README.zh-CN.md
  - docs/TOOLS.md
  - docs/install/README.md
  - docs/install/amp.md
  - docs/install/claude-code.md
  - docs/install/cline.md
  - docs/install/codex.md
  - docs/install/cursor.md
  - docs/install/gemini-cli.md
  - docs/install/generic.md
  - docs/install/opencode.md
  - docs/install/windsurf.md
  - examples/trajectory-hook.md
  - docs/RUNTIME-EFFICIENCY.md
  - CHANGELOG.md
priority: high
type: feature
ordinal: 85000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Users on 0.17/0.18 are not pulled forward because docs use unpinned npx and there is no update CLI. Add @latest install guidance and a safe package-owned update command with a read-only --check mode, global npm upgrade, and refresh of existing managed Windows HTTP task and copied skills; no background reminder layer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Install docs and MCP config examples use npx -y secondjudge-mcp@latest for auto-latest behavior.
- [x] #2 secondjudge-mcp update --check prints installed/latest versions and update availability without modifying files or installing; supports --json.
- [x] #3 secondjudge-mcp update upgrades a global npm install, verifies the installed version, and fails safely with guidance for npx caches and local checkouts.
- [x] #4 update refreshes an existing managed Windows HTTP task and copied skill directories when present; no background work, timers, polling, or telemetry.
- [x] #5 Tests cover version comparison, check/online failure, global upgrade, npx/local refusal, service/skill refresh; build, typecheck, and npm test pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
PR #15 opened against main (branch task-JM-86): https://github.com/xenstar/second-judge/pull/15. Left open to merge together with the future release. Automated patch review flagged src/update.ts for human review; task remains In Progress.

Backlog cleanup audit (2026-12-19): Confirmed complete and shipped in v0.19.0. PR #15 merged as bd43242; install docs/config examples use npx -y secondjudge-mcp@latest, src/update.ts and test/update.test.mjs implement and cover read-only check/json, global upgrade verification, npx/local refusal, Windows task and skill refresh, and failure recovery. Current main build/typecheck/full tests pass (527/527). Earlier patch review flagged src/update.ts for human review and no auto-accept receipt was recorded; owner explicitly directed completed backlog items be marked Done on 2026-12-19.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed and released the update path. Docs/config examples use npx -y secondjudge-mcp@latest; secondjudge-mcp update --check/--json is read-only; update upgrades a verified global npm install, safely refuses npx caches and local checkouts, refreshes an existing managed Windows HTTP task and copied skills, and adds no background polling or telemetry. Version comparison, failure, refusal, service, and skill refresh tests pass; merged in v0.19.0 and current full suite passes 527/527.
<!-- SECTION:FINAL_SUMMARY:END -->
