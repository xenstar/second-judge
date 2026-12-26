# Completion policy pilot: Codex and OpenCode (JM-112)

Date: 2026-12-26. Scope: the opt-in candidate completion runner only. This pilot does not issue strict receipts, change installed plugins or configuration, or activate the runner in any client.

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

| Finding | Evidence | Correction and status |
| --- | --- | --- |
| F1. Focused review rejected the real model's continuous score answers because the parser only accepted integers. | Early Codex pilot exposed scores such as 1.96 with probabilities summing to one. | Parser now accepts scores in [0, 2], validates the optional three-key distribution sum and expected mean within the shared rounding tolerance, and uses each answer's confidence. Real-shape and contradictory-distribution tests added. Fixed. |
| F2. A cached run reported `focused_review.status = not_run` and `semantic_criteria.verdict = not_run`, hiding the judgment that justified the cached decision. | Early Codex and OpenCode cached calls returned the stored decision but said no model review ran. | The ledger entry now stores the performed model review and a cache hit reports `performed: false`, `cached: true` with the original scores, verdicts and confidence. Covered by runner tests and visible in both final pilots. Fixed. |
| F3. A complete revision produced a false hold when model confidence fell just below the configured minimum. | Codex `sj-pilot-codex-3` returned `review`: focused scores were strong (1.86, 1.90, 0.20) but minimum answer confidence was 0.68 against the 0.70 threshold. Earlier Codex `sj-pilot-codex-2` held at focused confidence 0.62 and semantic pass confidence 0.52 with a negative criterion clause. The ground truth for these disposable revisions is finished work. | Kept fail-closed behavior and corrected the pilot criterion wording instead of weakening the product threshold. Final Codex and OpenCode runs approved at 0.84 and 0.79, and the bad revision still blocked. Remaining risk: 0.70 leaves little margin for model confidence variance; calibrate on real project data before changing defaults. |
| F4. Early parallel pilot capture mixed OpenCode audit records from another concurrent session. | Codex `sj-pilot-codex-3` showed OpenCode records from a different session; the audit file is shared. | Harness now extracts only top-level OpenCode session IDs from transcript events and filters audit lines by that ID; nested tool output cannot widen the filter. Final pilot capture is clean and recorded 0 unrelated records. |
| F5. Runner-audit parsing could crash the report on a partial JSON line, and unexpected call counts or inconsistent cache flags were not findings. | Harness code review found bare `JSON.parse` over the audit file and no analysis checks for runner errors, call count or cache flags. | Added tolerant JSONL parsing that preserves malformed lines as findings, plus findings for runner errors, call counts other than three, and inconsistent reuse/model-call flags. Two unit tests added. Fixed. |
| F6. The pilot prompt embedded an unquoted absolute repository path in the runner command, which would break when `--out` contains spaces. | Harness review found the prompt built `node .pilot/runner-call.mjs <absolute path>`. | The prompt now uses `node .pilot/runner-call.mjs` from the repository root; the call script defaults to `process.cwd()`. Prompt and setup tests added, including creation of the disposable repo, private policy and runner script. Fixed. |
| F7. The harness main path and client error paths had no executable coverage. | Review noted the script only ran through real clients and had no tests for timeout, missing runner calls, argument validation or output-directory errors. | Extracted injectable `runPilot(argv, deps)` while keeping the CLI entry. Tests now run a fake OpenCode client end to end (artifacts, session filtering, summary logging), simulate a SIGTERM/ETIMEDOUT client with no runner calls, and cover help, missing arguments, unsupported client and existing output directory. Fixed. |
| F8. A corrupted cached model-review object could pass the old shallow shape check and reach report builders. | Review identified stored model review validation only checked top-level fields and the semantic array type, not its entries. | Stored model reviews are now validated field by field, including every focused score and semantic criterion. A corrupted ledger test proves the cached decision still reuses safely with the legacy `not_run` detail; additional tests cover semantic confidence capped by reported confidence and out-of-range score/confidence answers. Fixed. |

No false approval, malformed answer, unavailable model call or retry exhaustion occurred in the final pilots. Earlier pilot runs did expose false holds (F1 and F3) and were corrected or recorded as calibration risk.

Limitation: the final live pilots in `sj-pilot-codex-4` and `sj-pilot-opencode-2` ran before the relative-command and parser-hardening changes (F4-F6). They exercised the same runner, policy and client versions, but not those final harness code paths verbatim; the hardening is covered by unit/setup tests rather than a new live model run.

## Recheck of escalated JM-111 review concerns

| Concern from the JM-111 review | Pilot or test evidence | Status and remaining limitation |
| --- | --- | --- |
| Real decision-model answers follow a different score contract than the runner assumed. | F1 above; both final pilots returned continuous 1.9x scores with validated distributions and passed. | Fixed and rechecked live. |
| Focused review must run only for moderate risk and must give concrete reasons. | Both final pilots ran focused review, approved the good revision and showed exact scores and a correction on the bad revision; unit tests cover malformed, blocking, unresolved and exact boundary scores (correctness/spec-match 1.5 and test-gap 0.5 pass; spec-match 0.5 requests changes). | Rechecked for the pilot change shape. High/critical live behavior was not piloted; unit tests keep human authorization required. |
| Semantic criteria must fail closed on low confidence, malformed answers or contradictions. | Both final pilots passed the exact criterion and failed the bad guide at confidence 1.00. Unit tests cover malformed, missing confidence, contradictory distribution, low confidence and the unresolved middle band. | Rechecked. No adversarial prompt was piloted. |
| Cache reuse must not call the model again and must preserve the decision. | Both final pilots have 3 runner calls and 2 model calls; call 2 is reused with `performed: false` and the full cached judgment. A focused-review test also removes the new stored field from the ledger and confirms an older ledger still reuses the decision without calling the model. | Rechecked live and by legacy-ledger test. |
| Transient model unavailability must fail closed and must not spend a retry attempt. | Unit test `transient model unavailability fails closed, does not spend a retry attempt...` passes. | Not triggered in the final live pilots; covered by tests only. |
| The three-attempt cap must stop unresolved work and must not be reset by small edits. | Completion/ledger tests pass; final pilots used maximum 1 attempt because two calls were approvals and one was a semantic block. | Cap behavior is covered by tests, not hit in the final live pilot. |
| The strict gate remains authoritative; no plugin activation or rollout. | Both clients' audit logs show gate calls returning `accepted: false`. Installed plugin and config files were not modified during the pilot. | Rechecked. Candidate runner remains advisory. |
| Enforcement and safety confidence were below auto-accept in the prior review. | Final build, typecheck and focused completion tests pass; full suite has 568 passes and 4 unrelated ClassEval dataset hash failures. | Remaining risk: one synthetic task shape and few live samples; rollout still requires broader calibration and owner approval. |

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
