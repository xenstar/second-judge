# Completion policy pilot: Codex and OpenCode (JM-112)

Date: 2026-12-26. Scope: the opt-in candidate completion runner only. This pilot does not issue strict receipts, change installed plugins or configuration, or activate the runner in any client.

Detailed finding proof and concern-by-concern recheck: [COMPLETION-PILOT-EVIDENCE.md](COMPLETION-PILOT-EVIDENCE.md).

## Exact commands

Run from the product checkout, with `%TEMP%` expanded to the local temp root (`C:\Users\Shadman\AppData\Local\Temp\opencode`):

```powershell
node scripts/completion-pilot.mjs --client codex --out "$env:TEMP\opencode\sj-pilot-codex-4"
node scripts/completion-pilot.mjs --client opencode --out "$env:TEMP\opencode\sj-pilot-opencode-2"
```

Each harness run creates its own disposable Git repository, private policy, completion state directory, client transcript and audit copies under `--out`. The Codex run uses an isolated `SECONDJUDGE_GATE_HOME` directory. The OpenCode audit lines are filtered to the session ID in that run's transcript, so unrelated sessions cannot leak into the result.

Inside each disposable repository the real client was prompted to perform the same four steps:

1. Set `src/feature.js` to `export const value = 2;` and put `Pilot installation step: run the configured check.` in `docs/guide.md`.
2. From the repository root, run the opt-in runner (`node .pilot/runner-call.mjs`).
3. Run it again unchanged to exercise cache reuse.
4. Replace the guide sentence with `Pilot installation step: omitted.` and run it again.

The policy enables focused review and one semantic criterion with `min_confidence: 0.7`. The criterion is the positive exact-sentence check `The guide contains this exact sentence: Pilot installation step: run the configured check.`

## Final pilot results

| Client | Run directory | Call 1 | Call 2 (unchanged) | Call 3 (bad guide) |
| --- | --- | --- | --- | --- |
| Codex | `sj-pilot-codex-4` | `approve`, focused pass confidence 0.84 (correctness 1.93, spec match 1.95, test gap 0.11), semantic pass confidence 1.00 | `approve`, reused, model not called again; original focused and semantic results shown with `cached: true` | `block`, semantic fail confidence 1.00 with exact criterion correction |
| OpenCode | `sj-pilot-opencode-2` | `approve`, focused pass confidence 0.79, semantic pass confidence 1.00 | `approve`, reused, model not called again; original focused pass 0.79 and semantic pass 1.00 shown with `cached: true` | `block`, semantic fail confidence 1.00 with exact criterion correction |

Both clients had a deterministic required check pass on all three calls. The bad revision deliberately keeps that green check, so the block is evidence that the semantic criterion, not a stale test result, caught the regression.

### Audit analysis

| Metric | Codex (`sj-pilot-codex-4`) | OpenCode (`sj-pilot-opencode-2`) |
| --- | --- | --- |
| Runner calls | 3 | 3 |
| Decisions (approve/review/block) | 2 / 0 / 1 | 2 / 0 / 1 |
| Deterministic check passes / failures | 3 / 0 | 3 / 0 |
| Model-backed calls | 2 | 2 |
| Cached reuses | 1 | 1 |
| Focused outcomes (pass/changes_requested/unresolved/invalid) | 2 / 0 / 1 / 0 | 2 / 0 / 1 / 0 |
| Semantic outcomes (pass/fail/unresolved/invalid) | 2 / 1 / 0 / 0 | 2 / 1 / 0 / 0 |
| Retry exhaustions / maximum attempts | 0 / 1 | 0 / 1 |
| Malformed answers | 0 | 0 |
| Unavailable model calls | 0 | 0 |
| Harness findings | none | none |

Codex produced 9 client audit records for its session, including `task_guard_started`, drift warnings, one `secondjudge_gate` call and a stop record. The gate call returned `accepted: false`, confirming that the strict gate was still the authority and did not accept incomplete evidence. OpenCode produced 12 matched audit records for its session, including two `secondjudge_gate` calls that both returned `accepted: false`. The Codex raw audit was re-analyzed with the current analyzer after the count fields were added; the raw decisions are unchanged.

Installed client files were not touched during the pilot: the OpenCode Second Judge plugin and `opencode.json` last changed the previous day, and `C:\Users\Shadman\.codex\config.toml` last changed at 13:27 local time on 26 December, before the 15:50 local pilot run.

## Findings and corrections

- **F1 — continuous scores.** Early Codex answers were rejected by an integer-only parser; the runner now validates continuous scores and probability distributions. Fixed.
- **F2 — cached review detail.** Cached calls now preserve the original focused and semantic judgment while reporting `performed: false`. Fixed.
- **F3 — false hold at low confidence.** Codex run 3 held at confidence 0.68 below 0.70; the threshold stayed fail-closed and the pilot criterion wording was corrected. Final runs approved at 0.84 and 0.79. Fixed in the pilot; threshold margin remains a calibration risk.
- **F4 — concurrent audit leakage.** Harness now extracts only top-level OpenCode session IDs and filters audit lines by that ID. Fixed.
- **F5 — tolerant audit parsing.** Malformed runner-audit lines, runner errors, unexpected call counts and inconsistent cache flags are now findings instead of crashes. Fixed.
- **F6 — path-safe runner command.** The prompt uses `node .pilot/runner-call.mjs` from the repository root instead of an unquoted absolute path. Fixed.
- **F7 — harness error paths.** Injectable `runPilot` tests cover a fake client, timeout, missing runner calls, CLI validation and existing output directories. Fixed.
- **F8 — stored report validation.** Cached model reviews are validated field by field; corrupted cached data falls back safely without another model call. Fixed.

No false approval, malformed answer, unavailable model call or retry exhaustion occurred in the final pilots. Earlier pilot runs did expose false holds (F1 and F3), corrected or recorded as calibration risk. Full proof for each finding is in [COMPLETION-PILOT-EVIDENCE.md](COMPLETION-PILOT-EVIDENCE.md).

Limitation: the final live pilots in `sj-pilot-codex-4` and `sj-pilot-opencode-2` ran before the harness hardening and stored-report validation changes (F4-F8). They exercised the same runner, policy and client versions, but not those final harness code paths verbatim; the hardening is covered by unit and setup tests rather than a new live model run.

## Recheck of escalated JM-111 review concerns

- Real continuous score contract: fixed and rechecked live in both final pilots.
- Moderate-risk focused review: live rechecked for the pilot change shape; high/critical behavior remains unit-tested and requires human authorization.
- Semantic fail-closed behavior: live rechecked on pass/fail; malformed, contradictory, low-confidence and middle-band cases remain unit-tested.
- Cache reuse: live rechecked with `performed: false`, plus legacy and corrupted-ledger tests.
- Transient model unavailability: fail-closed and retry-neutral behavior covered by tests, not triggered live.
- Three-attempt cap: covered by completion/ledger tests, not reached in the final live pilots.
- Strict gate authority and no rollout: both clients' audit logs show `accepted: false`; installed plugin and config files were untouched.
- Enforcement and safety confidence: build, typecheck and focused completion tests pass; full suite has 568 passes and 4 unrelated ClassEval dataset hash failures. One synthetic task shape and few live samples remain; rollout still needs broader calibration and owner approval.

Detailed evidence table: [COMPLETION-PILOT-EVIDENCE.md](COMPLETION-PILOT-EVIDENCE.md).

## Verification run

```powershell
npm run build
npm run typecheck
node --test test/completion*.test.mjs test/completion-pilot.test.mjs
npm test
```

- Build and typecheck passed.
- Completion and pilot group: 53/53 passed after the score, cache, harness error-path, stored-report validation and migration-compatibility tests.
- Full `npm test`: 568 passed, 4 failed. All four failures are `test/bench-classeval.test.mjs` reporting the same pinned ClassEval dataset SHA-256 mismatch (got `e87082e4...`, expected `50a1ac0e...`), unrelated to the completion runner changes.

## Artifacts

All paths are under `%TEMP%\opencode\`:

- `sj-pilot-codex-4\pilot-summary.json`, `transcript.jsonl`, `stderr.log`, `opencode-audit-new.jsonl`
- `sj-pilot-codex-4\repo\.pilot\runner-audit.jsonl`
- `sj-pilot-opencode-2\pilot-summary.json`, `transcript.jsonl`, `opencode-audit-new.jsonl`
- `sj-pilot-opencode-2\repo\.pilot\runner-audit.jsonl`

The disposable repositories and private policy/state files are not part of the product checkout and are not committed.
