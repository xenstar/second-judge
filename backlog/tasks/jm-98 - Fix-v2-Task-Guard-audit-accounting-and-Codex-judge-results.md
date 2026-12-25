---
id: JM-98
title: Fix v2 Task Guard audit accounting and Codex judge results
status: In Progress
assignee:
  - '@codex'
created_date: '2026-12-24T18:47:51Z'
updated_date: '2026-12-24T19:32:43Z'
field_updated_at:
  status: '2026-12-24T18:48:24.294Z'
  assignee: '2026-12-24T18:48:24.294Z'
  content: '2026-12-24T19:32:43.430Z'
labels: []
milestone: m-0
dependencies: []
modified_files:
  - examples/opencode-gate/secondjudge-gate.js
  - plugins/secondjudge/scripts/gate.mjs
  - test/codex-gate.test.mjs
  - test/codex-task-guard.test.mjs
  - test/opencode-gate.test.mjs
  - test/task-guard.test.mjs
priority: high
type: bug
ordinal: 113000
workflow_history:
  - at: '2026-12-24T18:47:52Z'
    status: To Do
  - at: '2026-12-24T18:48:24Z'
    from: To Do
    status: In Progress
  - at: '2026-12-24T19:23:30Z'
    checked: {ac: [1, 2, 3, 4, 5, 7]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
OpenCode v2 wraps real Code Mode tool names in output.metadata.toolCalls, causing shell/search text that mentions Second Judge to be counted as judge calls and hiding valid judge results. Codex counts judge calls but never records judge_result events. Repair both audit paths while retaining fail-closed acceptance semantics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 OpenCode v2 uses metadata.toolCalls to distinguish real judge calls from shell/search text that merely mentions Second Judge.
- [x] #2 Real metadata-tagged gate and verify results are parsed, including Logs-wrapped JSON and summary-only verify payloads, without approving incomplete claim results.
- [x] #3 Malformed and failed judge calls are recorded with clear reasons and remain rejected.
- [x] #4 Codex logs judge_result audit events for adjudicative gate/verify calls with accepted status and reason.
- [x] #5 Regression tests cover false positives, metadata-tagged calls, wrapped/summary/error payloads, and Codex judge_result logging.
- [ ] #6 Build, typecheck, full tests, and live hook/audit smoke checks pass.
- [x] #7 Changes remain local on the task branch; no push or PR is created.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
JM-98 implementation notes (2026-12-25): OpenCode v2 judge detection now trusts metadata.toolCalls when present, parses wrapped/metadata-tagged gate/verify results, records failed judge calls, and fails closed on summary-only verify payloads. Codex PostToolUse now records judge_result for gate/verify calls with accepted state and reason, including failed, non-auto, malformed, and incomplete results. Regression coverage added for shell/search false positives, metadata-tagged gate/verify calls, Logs-wrapped JSON, count-only verify summaries, error payloads, and Codex judge_result logging.

Verification: npm run build passed; npm run typecheck passed; targeted suite node --test test/codex-gate.test.mjs test/codex-task-guard.test.mjs test/opencode-gate.test.mjs test/task-guard.test.mjs passed 40/40. Full npm test passed 525/531 with six failures outside this patch: four bench-classeval dataset SHA-256 mismatches, one evidence Windows-sandbox symlink EPERM, and one task-guard-live timeout/cost-unavailable failure that also fails when run alone.

OpenCode installed gate was updated from the task worktree and its offline smoke test passed (shellKind=null, verifyAccepted=true); backup was saved before replacement. Codex cached plugin was verified in an isolated /tmp smoke as emitting judge_call followed by judge_result accepted=true, then restored to the original approved 0.20.0 script because live Codex hook content needs reapproval/restart. Post-approval audit rows show hooks executing for other Codex sessions, but the restored cached script does not emit judge_result. Live Codex hook/audit verification remains open. Work is local on task-JM-98 only; no push or PR.

Post-commit Codex installation (2026-12-25 03:31 local): installed the committed patched gate.mjs into C:\Users\Shadman\.codex\plugins\cache\second-judge\secondjudge\0.20.0\scripts\gate.mjs. Backed up the previous file to C:\Users\Shadman\.codex\backups\jm98-install-codex-20261225-033150\gate.mjs. Source and installed SHA-256 match: CFCBE55DEC32E8E5C2EDA725922971DB31F8DDBF8884638B5AE5D9959701D91C. Installed-file smoke in an isolated SECONDJUDGE_GATE_HOME exited 0 and wrote judge_call then judge_result (gate, accepted=true, reason=auto_accepted). Live Codex hook verification still requires hook reapproval/restart; broad full-suite failures and AC #6 remain unchanged.
<!-- SECTION:NOTES:END -->
