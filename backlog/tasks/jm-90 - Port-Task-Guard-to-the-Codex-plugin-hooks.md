---
id: JM-90
title: Port Task Guard to the Codex plugin hooks
status: In Progress
assignee:
  - '@opencode'
created_date: '2026-12-19T11:00:55Z'
updated_date: '2026-12-19T11:17:34Z'
labels:
  - hooks
  - codex
  - task-guard
milestone: m-0
dependencies: []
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
- [ ] #1 UserPromptSubmit starts or redirects the persisted per-session objective from the prompt, while short follow-ups preserve it.
- [ ] #2 PostToolUse observes tool results, persists Task Guard state across hook processes, and returns local stall/cycle advisories as PostToolUse hookSpecificOutput.additionalContext.
- [ ] #3 Advisories are marked delivered only when actually returned to Codex, and recovery/recurrence/inconclusive outcomes follow the existing Task Guard semantics.
- [ ] #4 Capped Jev drift checks run on milestones or local anomalies with a shared per-session budget, default-on when OPENROUTER_API_KEY is configured, mock-transport testable, and never fabricate advice on failure.
- [ ] #5 SECONDJUDGE_TASK_GUARD=0 disables Task Guard and SECONDJUDGE_TASK_GUARD_DRIFT=0 disables only model drift checks without breaking the completion gate.
- [ ] #6 Stop closes open Task Guard warnings as inconclusive and preserves existing Stop completion-gate behavior.
- [ ] #7 Audit rows use existing task_guard_* schema so task-guard-report.js --file can summarize the Codex audit log.
- [ ] #8 Plugin README and Codex install guide document Task Guard behavior, environment controls, and limits.
- [ ] #9 New Codex Task Guard tests plus the full npm run build, npm run typecheck, npm test, and existing Codex gate tests pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 secondjudge_gate returned auto accept on the final diff, test output, and claims; receipt recorded in notes.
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
<!-- SECTION:NOTES:END -->
