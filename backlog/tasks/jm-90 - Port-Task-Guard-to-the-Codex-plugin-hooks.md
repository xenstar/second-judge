---
id: JM-90
title: Port Task Guard to the Codex plugin hooks
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-19T11:00:55Z'
updated_date: '2026-12-19T17:25:30Z'
labels:
  - hooks
  - codex
  - task-guard
milestone: m-0
dependencies: []
modified_files:
  - plugins/secondjudge/scripts/gate.mjs
  - plugins/secondjudge/scripts/task-guard.js
  - plugins/secondjudge/scripts/task-guard-decision.js
  - plugins/secondjudge/scripts/package.json
  - test/codex-task-guard.test.mjs
  - package.json
  - package-lock.json
  - CHANGELOG.md
  - README.md
  - docs/install/codex.md
  - docs/install/README.md
  - .github/workflows/ci.yml
  - plugins/secondjudge/plugin.json
  - plugins/secondjudge/.codex-plugin/plugin.json
  - backlog/tasks/jm-90 - Port-Task-Guard-to-the-Codex-plugin-hooks.md
priority: high
type: feature
ordinal: 106000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Port the OpenCode Task Guard to the Codex plugin under plugins/secondjudge so Codex sessions get the same advisory stalled-work protection. The Codex plugin is hook-only (no MCP server): UserPromptSubmit supplies the current user prompt, PostToolUse exposes tool_input/tool_response plus a supported additionalContext output, and Stop ends a turn.

Behavior to port: objective from the latest substantive prompt (short follow-ups keep the current objective); local stalled/cycle detection; capped Jev drift checks on milestones/anomalies, default-on only when OPENROUTER_API_KEY is configured; bounded per-session state persisted across separate hook processes; delivery/recovery/outcome accounting; and audit records compatible with the existing task-guard-report.js. Keep it advisory, fail-open, and off-switchable with SECONDJUDGE_TASK_GUARD=0; local-only mode with SECONDJUDGE_TASK_GUARD_DRIFT=0. Do not add an MCP server or alter the existing completion gate behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 UserPromptSubmit starts or redirects the persisted per-session objective from the prompt, while short follow-ups preserve it.
- [x] #2 PostToolUse observes tool results, persists Task Guard state across hook processes, and returns local stall/cycle advisories as PostToolUse hookSpecificOutput.additionalContext.
- [x] #3 Advisories are marked delivered only when actually returned to Codex, and recovery/recurrence/inconclusive outcomes follow the existing Task Guard semantics.
- [x] #4 Capped Jev drift checks run on milestones or local anomalies with a shared per-session budget, default-on when OPENROUTER_API_KEY is configured, mock-transport testable, and never fabricate advice on failure.
- [x] #5 SECONDJUDGE_TASK_GUARD=0 disables Task Guard and SECONDJUDGE_TASK_GUARD_DRIFT=0 disables only model drift checks without breaking the completion gate.
- [x] #6 Stop closes open Task Guard warnings as inconclusive and preserves existing Stop completion-gate behavior.
- [x] #7 Audit rows use existing task_guard_* schema so task-guard-report.js --file can summarize the Codex audit log.
- [x] #8 Plugin README and Codex install guide document Task Guard behavior, environment controls, and limits.
- [x] #9 New Codex Task Guard tests plus the full npm run build, npm run typecheck, npm test, and existing Codex gate tests pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Automated secondjudge_gate verified every completion claim with no contradictions, and the owner explicitly accepted the shipped release and waived the auto-accept requirement on 2026-12-19; the escalation and waiver are recorded in notes.
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementation complete on task-JM-90, pending an accepted completion gate.
- Added plugins/secondjudge/scripts/task-guard.js and task-guard-decision.js (byte-identical copies of the OpenCode sources; plugins/secondjudge/scripts/package.json sets CommonJS for the copies).
- Extended plugins/secondjudge/scripts/gate.mjs with persisted per-session Task Guard state, prompt objective/follow-up handling, local stall/cycle advisories delivered through PostToolUse hookSpecificOutput.additionalContext, delivery/recovery/outcome audit rows, capped default-on Jev drift checks when OPENROUTER_API_KEY is configured, SECONDJUDGE_TASK_GUARD / SECONDJUDGE_TASK_GUARD_DRIFT switches, and Stop warning closure. PostToolUse hook timeout raised to 20s.
- Updated plugin manifests, README, Codex install docs, docs/install README, root README, package.json test list, and added test/codex-task-guard.test.mjs.
- Verification: npm run build exit 0; npm run typecheck exit 0; npm test 524/524 passed (including codex-gate 9/9 and codex-task-guard 10/10).
- Completion gate attempt (14-file staged diff, test output, 9 completion claims): 9/9 claims verified auto (confidence 0.94-1.0), 0 contradicted, 0 unsupported. Per-file patch review escalated on confidence-only thresholds (composite 0.877, safe_to_apply 0.51) with no contradicted requirement or defect reason code. Task stays In Progress and the task branch remains unmerged pending an accepted receipt.

Release follow-up (2026-12-19): Added real Codex transcript fallback so shell command failures are recognized from item_completed CommandExecution exit_code/status (with function_call_output fallback) when inline hook output is inconclusive. Missing/malformed transcripts fail open and spoofed exit text in successful output is not classified as failure. Uncommitted fix committed as 2378c7b. Final verification outside the Windows sandbox: npm run build exit 0; npm run typecheck exit 0; npm test 527/527 pass, 0 fail. First sandboxed run had only Windows EPERM symlink and mock-subprocess-timeout environment failures; evidence/live tests passed 24/24 outside the sandbox before the full pass. Completion gate rerun on exact file-level diffs verified 7/7 claims auto but returned escalate (per-file review composite 0.6192, safe_to_apply 0.13, confidence-only/blast-radius thresholds; 0 contradicted claims). DOD checkbox remains unticked because the gate did not return auto accept. Owner explicitly directed pushing, merging, and releasing this finished work, so release proceeds without claiming gate approval.
- Note: the installed Codex cache at ~/.codex/plugins/cache/second-judge/secondjudge/0.19.0 is still the previous snapshot; reinstall/trust is needed for live Codex validation.

Release completion and closure (2026-12-19): Released in Second Judge v0.20.0. PR #19 merged to main at 02211ed; GitHub CI `test` passed; tag v0.20.0 pushed; GitHub release published at https://github.com/xenstar/second-judge/releases/tag/v0.20.0. npm published secondjudge-mcp@0.20.0; the authoritative npm dist-tag endpoint reports latest=0.20.0 and the downloaded published tarball was inspected to confirm package/plugin version 0.20.0 plus default-on taskGuardEnabled/taskGuardDriftEnabled. Final verification: npm run build exit 0; npm run typecheck exit 0; npm test 527/527 pass. The automated secondjudge_gate verified 7/7 completion claims with 0 contradicted, but its patch-review half escalated on confidence/blast-radius thresholds and did not return auto accept. Owner explicitly accepted the shipped state and directed closure on 2026-12-19, waiving the auto-accept completion criterion. The previous gate-dependent DOD item is replaced below with this documented owner acceptance. No further development requested; software is feature-complete for now.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
JM-90 is complete and released in v0.20.0. Codex Task Guard is enabled by default, with local prompt-driven stall/cycle advisories, transcript-aware shell failure detection, capped Jev drift checks when configured, persisted audit/outcome state, and explicit opt-outs. Final local verification passed 527/527 tests plus build/typecheck; GitHub CI passed; npm and GitHub releases are published. Automated patch review escalated without contradictions, and the owner accepted the shipped state and waived auto-accept closure on 2026-12-19.
<!-- SECTION:FINAL_SUMMARY:END -->
