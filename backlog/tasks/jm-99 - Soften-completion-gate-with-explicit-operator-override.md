---
id: JM-99
title: Soften completion gate with explicit operator override
status: Done
assignee: []
created_date: '2026-12-25T11:04:40Z'
updated_date: '2026-12-25T12:42:00Z'
field_updated_at:
  content: '2026-12-25T12:42:00.051Z'
  status: '2026-12-25T12:42:00.051Z'
labels: []
dependencies: []
modified_files:
  - examples/opencode-gate/secondjudge-gate.js
  - plugins/secondjudge/scripts/gate.mjs
  - test/opencode-gate.test.mjs
  - test/codex-gate.test.mjs
  - examples/opencode-gate/README.md
  - examples/opencode-gate/finish-task.md
  - examples/opencode-gate/verify.md
  - plugins/secondjudge/README.md
priority: high
type: bug
ordinal: 114000
workflow_history:
  - at: '2026-12-25T11:04:43Z'
    status: In Progress
  - at: '2026-12-25T11:19:19Z'
    checked: {ac: [1, 2, 3, 4, 5, 6]}
  - at: '2026-12-25T12:42:00Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
OpenCode blocks Done when an explicit user-authorized task has only an operator note, and OpenCode still counts ordinary shell commands mentioning gate names as judge calls when metadata is absent. Add a clear audited operator override to OpenCode and Codex standard gates while preserving auto-accept and signed receipt semantics, and restrict OpenCode implicit judge detection to Code Mode wrapper tools.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 OpenCode and Codex standard gates accept explicit operator override notes, including existing 'Operator authorized completion' phrasing, while auto-accepted receipts and enhanced signed verification remain intact.
- [x] #2 Operator override decisions are recorded distinctly in both harnesses' audit logs; missing or unrelated notes still block Done.
- [x] #3 OpenCode falls back to code/script/command scanning only for Code Mode wrapper tools, so ordinary shell/search calls are not counted as judge calls when metadata is absent.
- [x] #4 Regression tests cover OpenCode and Codex override allow/audit behavior, negative override cases, and OpenCode shell false-positive detection.
- [x] #5 Docs describe the operator override and its explicit user-authorization boundary without weakening the auto-accept rule.
- [x] #6 Targeted tests, build, typecheck, and local installed hook smoke checks pass; Codex cached gate update is handled safely.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
JM-99 implementation notes (2026-12-25): OpenCode and Codex standard gates now accept an explicit operator override note (including 'Operator override: user explicitly authorized completion.' and existing 'Operator authorized completion.' phrasing) and log operator_override instead of blocked. Auto-accepted gate receipts remain strict; OpenCode Enhanced Verification still requires signed approval because operator override is disabled for signed tasks. OpenCode implicit judge detection now scans code/script/command only for Code Mode wrapper tools (execute/code/code-mode), so ordinary shell/search commands mentioning gate names are not recorded as judge calls when metadata is absent. Docs and local OpenCode AGENTS/finish-task/verify commands explain that only explicit user authorization permits an override and agents must not add it on their own initiative. Verification: targeted node --test test/opencode-gate.test.mjs test/codex-gate.test.mjs passed 17/17; npm run build passed; npm run typecheck passed; full npm test passed 531/531 outside sandbox after using the LF ClassEval dataset fixture (fresh worktree initially had CRLF causing four dataset SHA mismatches). Local install: OpenCode plugin backed up to C:\Users\Shadman\.config\opencode\backups\jm99-install-20261225-190925 (installed SHA256 AED1E6B59C3C881C2A3BEB50D20669FE62E77EDB642DE1DE4D8581441B2CC36C); isolated installed smoke allowed OVL-4 via operator_override with shellJudgeCalls=0. Codex cached gate backed up to C:\Users\Shadman\.codex\backups\jm99-install-20261225-191047; source and installed SHA256 D4AD18BF78295E528AD2FCE1EB0D494D76A581E32E778392D51F47D0B21D9C76; installed smoke allowed OVL-4 via operator_override. Codex may require a session restart/reapproval to load the cached script.

Operator override: user explicitly authorized completion. Release verification (2026-12-25): fix PR #34 merged at ad67cff2bd67a95a639c5b2ae48357420407b87f; release PR #35 merged at 34b528f8067ead4c5e790a572316fae48a77719a; GitHub release https://github.com/xenstar/second-judge/releases/tag/v0.20.3 is live and points to 34b528f8067ead4c5e790a572316fae48a77719a; npm secondjudge-mcp@0.20.3 published and verified with version=0.20.3, dist-tags.latest=0.20.3, gitHead=34b528f8067ead4c5e790a572316fae48a77719a. Release checks: build passed, typecheck passed, full npm test 531/531 passed, npm pack --dry-run produced 114 files with private-path check passed, PR CI runs and post-merge main CI succeeded.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shipped in v0.20.3: explicit audited operator override for OpenCode and Codex standard completion gates, strict receipts and signed Enhanced Verification preserved, and OpenCode shell false-positive judge detection fixed.
<!-- SECTION:FINAL_SUMMARY:END -->
