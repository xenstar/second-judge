# Completion-gate evaluation handoff

This handoff covers the offline v0.21.0 candidate policy. It is **not active** in MCP tools, Codex hooks, OpenCode hooks or Backlog enforcement. The existing strict gate remains the live default and the only authority for receipts and completion.

## Replay steps

Run from the repository root after installing dependencies:

```powershell
npm run build
node scripts/completion-gate.mjs replay-strict test/fixtures/completion/strict-cases.json
node scripts/completion-gate.mjs shadow test/fixtures/completion/calibration-set.json --split=calibration
node scripts/completion-gate.mjs shadow test/fixtures/completion/calibration-set.json --split=held-out
node scripts/completion-gate.mjs shadow test/fixtures/completion/calibration-set.json --split=all
node scripts/completion-gate.mjs triage test/fixtures/completion/triage-board --ids=JM-101,JM-102,JM-103,JM-104,JM-105,JM-106,JM-107,JM-999
node --test test/completion*.test.mjs
```

The shadow command accepts optional `--out=report.json` to save a report. Triage writes only to stdout and deliberately has no output-file option.

## Synthetic before/after metrics

The only before/after comparison available here is on the frozen synthetic fixture. **None of these numbers is field accuracy.** Strict captures are synthetic saved judgments, and labels were authored with the fixture rather than independently reviewed by a human. Private historical logs were not copied into the repository.

On the same 128 synthetic cases (64 calibration, 64 held-out):

| Measure | Strict replay | Candidate policy |
|---|---:|---:|
| Non-auto / non-approve | 96 / 128 | 88 / 128 (64 block + 24 review) |
| Low-risk correct cases approved | 8 / 16 (50%) | 16 / 16 (100%) |
| Moderate-risk correct cases approved | 12 / 24 (50%) | 24 / 24 (100%) |
| High-risk correct cases approved | 8 / 16 (50%) | 0 / 16 (held for strict review and human authorization) |
| Critical-risk correct cases approved | 4 / 8 (50%) | 0 / 8 (held for strict review and human authorization) |
| False approvals on labeled incomplete/indeterminate cases | 0 | 0 |
| Critical false approvals | 0 / 16 critical cases | 0 / 16 critical cases |
| Invalid requests | 0 / 128 (0%) | 0 / 128 (0%) |
| Median candidate evaluations per case | n/a | 1 |
| Strict/candidate disagreements | n/a | 44 / 128 |

Calibration and held-out reports are separate and both meet the proposed synthetic diagnostic targets: zero critical false approvals, at least 90% low-risk correct-case approval, at least 75% moderate-risk correct-case approval, median attempts at most two, and invalid requests below 1%. The 44 disagreements are expected: the synthetic strict capture auto-approves some confident high/critical cases, while the candidate policy always withholds them for strict review and explicit human authorization. The synthetic labels are therefore not an independent safety verdict.

## Unresolved cases and limitations

- **No independent field labels.** The public fixture is synthetic; a private, sanitized historical set with labels recorded before scores are revealed and disagreement resolution is still required before making field-accuracy claims.
- **Opt-in runner with optional model review.** `secondjudge-mcp completion check` runs owner-configured checks itself, binds results to the exact revision and persists the dedup/retry ledger. An owner policy may opt into focused model review for moderate risk and semantic criteria through the configured decision-model transport; defaults keep model calls off and it never issues receipts. See [COMPLETION-RUNNER.md](COMPLETION-RUNNER.md).
- **No plugin activation or real-client audit yet.** Model review and the runner stay CLI-only until local Codex/OpenCode sessions are tested and their logs reviewed.
- **No automatic activation.** `evaluateCandidate` and `completion check` are opt-in advisory paths; there is no MCP argument, hook activation path, or automatic policy switch. Strict gate remains the completion authority.
- **High and critical work remains held by design.** Approval requires strict review plus human authorization bound to the exact reviewed diff and task-completion scope. Completion never grants deploy or privileged permission.
- **Offline client checks only.** Codex and OpenCode parity tests exercise the real local parsers and hooks, not live sessions or the Codex signed Enhanced Verification path.
- **Fixture rule defaults.** Risk path rules are conservative built-in defaults; project-specific trusted rule loading is not implemented.

## Read-only triage behavior

`triage` takes an explicitly scoped board root and task IDs. It reads task files, skips Done tasks, reports unknown IDs and never writes tasks, receipts or statuses. Fixture coverage classifies:

- `ready for recheck` — structured evidence currently passes; a fresh strict gate and independent review are still required.
- `missing evidence` — no completion record, malformed record, stale evidence or missing required proof.
- `incomplete` — failed required check, failed criterion or unresolved material finding.
- `human review` — required strict review, human authorization, unknown scope or a historical approval attached to a different revision.

A historical approval never authorizes closing a different revision. The report is advisory and does not issue receipts.

## Opt-in rollout prerequisites

Do not enable the candidate policy by default. Before any opt-in rollout, the project owner and reviewing agent should require:

1. Independent review of the task commits, tests and this handoff.
2. A private sanitized historical calibration set with pre-score labels and human disagreement resolution.
3. Live trusted-runner evidence and criterion-verification wiring with tests against real client entry points.
4. Shadow comparison on frozen real cases showing zero critical false approvals and acceptable per-risk false-hold rates.
5. An explicit opt-in setting that cannot be enabled by the agent under review, plus an audit trail separating candidate shadow results from strict receipts.
6. A signed strict receipt or explicit owner override for any task closed before opt-in. Candidate output alone must never unlock Done.

## Rollback

The candidate is not wired into any live policy, so there is nothing to turn off today. To withdraw this research branch, do not merge it, or revert its task commits on the integration branch. After any future opt-in implementation, rollback must restore the strict gate as the sole authority, stop candidate shadow writes, retain existing signed receipts and audit logs, and never convert prior candidate approvals into strict approvals.

## Implementation commits for review

| Task | Revision |
|---|---|
| JM-100 offline strict replay | `825d7f4` |
| JM-101 synthetic calibration set | `1e15c92` |
| JM-102 trusted check binding | `de1cc17` |
| JM-103 criterion verification | `45028d2` |
| JM-104 risk classification | `51caea6` |
| JM-105 candidate policy | `b3f5ab4` |
| JM-106 deduplication and retry cap | `8fa9959` |
| JM-107 shadow comparison | `030fdb1` |
| JM-108 client parity | `a10262f` |
| JM-109 read-only triage and handoff | `c21af79` |
| JM-110 trusted completion runner | branch head on `task-JM-110` |

All tasks remain In Progress in Backlog because each strict gate returned review or escalate rather than an accepted auto receipt. No operator override was used, and no work was marked Done.
