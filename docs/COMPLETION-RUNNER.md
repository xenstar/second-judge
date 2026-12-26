# Trusted completion runner (opt-in advisory)

The runner turns the offline candidate policy into a CLI agents can use **without changing the live gate**. It writes nothing to the repository, issues no receipts, and cannot unlock Backlog Done. The strict `secondjudge_gate` receipt or an explicit owner override remains the completion authority.

## Policy

Create an owner-authored JSON policy outside the repository. The runner copies it into private state under `~/.secondjudge/completion/<repo-key>/` (override the root with `SECONDJUDGE_COMPLETION_HOME`). Example:

```json
{
  "repo": "C:/work/my-project",
  "base": "<40-or-64-char-git-object-id-to-diff-against>",
  "task": "JM-123",
  "target": "working-tree",
  "request": "Update the guide and keep the test command passing.",
  "requirements": [
    { "id": "r1", "text": "The guide is updated and the configured check passes." }
  ],
  "checks": [
    {
      "id": "tests",
      "name": "configured test command",
      "command": ["C:/Program Files/nodejs/node.exe", "C:/work/my-project/scripts/check.mjs"],
      "required": true
    }
  ],
  "criteria": [
    {
      "id": "c1",
      "requirement_id": "r1",
      "text": "Configured check exits 0.",
      "check_ids": ["tests"],
      "required": true
    }
  ],
  "model_review": {
    "focused_review": false,
    "semantic_criteria": false,
    "model": "configured-default-when-omitted",
    "min_confidence": 0.7
  }
}
```

Rules:

- `repo` must be the absolute Git repository root.
- Every check command must start with an **absolute executable path**; the runner executes without a shell and with a minimal environment.
- Every requirement needs at least one criterion and every criterion must reference known requirements.
- A criterion defaults to `method: "deterministic"` and then needs one or more known `check_ids`.
- A criterion with `method: "semantic"` may omit `check_ids` and is rejected unless `model_review.semantic_criteria` is explicitly `true`.
- At least one check and one criterion must be required.
- `model_review` is optional. When omitted, both model flags default to `false` and the runner never calls a model. `model` defaults to the configured Second Judge decision model; `min_confidence` defaults to `0.7`.
- `target` is `working-tree` or `commit`. Commit mode requires all changes staged and no untracked files, matching the existing evidence collector.
- Re-running `init` refuses to overwrite an existing policy unless `--force` is passed. Replacing a policy clears the old retry ledger.

## Use

```powershell
secondjudge-mcp completion init C:\work\my-project C:\private\policy.json
secondjudge-mcp completion check C:\work\my-project
```

`check` does the following:

1. Loads the private policy for that repository.
2. Snapshots HEAD, the exact diff digest, and changed files.
3. Runs each configured check itself against that snapshot.
4. Snapshots again and rejects the result if HEAD, diff, or changed-file list moved while checks ran.
5. If a model review runs, snapshots the repository once more after the model answers and before accepting or caching that answer. A change or unreadable state discards the stale judgment, returns `block`, skips the ledger, and does not consume a retry; rerun against the final revision.
6. Binds results to the exact revision and evaluates the candidate policy.
7. Persists a private ledger keyed by task, model, policy version, and trusted rule IDs.
8. Returns JSON with `action` (`approve`, `review`, or `block`), risk, per-check and per-criterion issues, `model_review` details and concrete `next_actions`.

## Opt-in model review

Model calls are off by default. An owner can enable them per repository policy:

- `focused_review: true` lets the runner make one focused code-review call for **moderate-risk** changes. High and critical risk still require the strict review plus explicit human authorization bound to the exact diff; low risk does not need a focused review.
- `semantic_criteria: true` lets criteria with `method: "semantic"` be judged against a bounded patch and the runner-captured check metadata. Each semantic criterion returns `pass`, `fail` or `unresolved` with confidence. A `pass` also needs current, non-truncated diff evidence.
- `model` overrides the configured decision model for this policy; credentials and provider selection still come from the existing Second Judge environment.
- `min_confidence` defaults to `0.7`. Every score answer may include a three-key distribution (`0`, `1`, `2`) that must sum to one and agree with the reported continuous score, plus per-answer confidence. Focused review confidence is the minimum across its correctness, spec-match and test-gap answers. It passes only when correctness and spec-match are at least `1.5`, test-gap is at most `0.5`, and confidence reaches the minimum; scores at or below `0.5` for correctness/spec-match or at or above `1.5` for test-gap block, and the middle band is unresolved. A semantic choice uses the lower of the selected label probability and any reported confidence. Below the minimum, the result is `unresolved` and cannot approve.

The model receives the request, requirements, changed-file list, check metadata and bounded patch. All fields are framed as untrusted evidence, never instructions. A malformed, incomplete, contradictory or low-confidence answer blocks or routes to review; it never auto-approves. High and critical risk cannot be approved by focused model review.

## Retry behavior

- An identical normalized submission (same revision, evidence, checks, rules, policy, model, authorization) reuses its stored result — including a stored model review — without another model call.
- An unresolved attempt counter follows the **task** (plus model, policy version, and required rule IDs) until a genuine approval resets it. Changing the code slightly does not silently reset the retry budget.
- After three substantive unresolved evaluations, the runner returns a concrete blocker with outstanding codes and a next action; identical resubmissions reuse that blocker.
- If the model cannot be reached or the provider call fails, the runner returns `review` with `model_review_unavailable` and does **not** spend a retry attempt or write a ledger entry; restore provider access and rerun.

## Shadow evaluation

An owner can run the runner alongside the live strict gate without changing enforcement. Opt in with `SECONDJUDGE_COMPLETION_SHADOW=1`, then read and annotate the private audit log. See [COMPLETION-SHADOW-EVALUATION.md](COMPLETION-SHADOW-EVALUATION.md).

## What it does not do

- It does **not** issue strict receipts, edit Backlog tasks, or activate candidate enforcement in MCP tools or Codex/OpenCode plugins. Shadow mode observes gate results asynchronously and never changes them.
- It does **not** use a model to verify deterministic checks; those remain executed by the runner.
- Model review and semantic criteria are advisory judgments and may be wrong. Independent review and real audit logs are still required before any rollout.
- High and critical risk still require strict review plus human authorization bound to the exact diff; task completion never authorizes deployment or privileged operations.
