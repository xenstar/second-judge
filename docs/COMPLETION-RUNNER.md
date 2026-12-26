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
  ]
}
```

Rules:

- `repo` must be the absolute Git repository root.
- Every check command must start with an **absolute executable path**; the runner executes without a shell and with a minimal environment.
- Every requirement needs at least one criterion and every criterion must reference known requirements and check IDs.
- At least one check and one criterion must be required.
- `target` is `working-tree` or `commit`. Commit mode requires all changes staged and no untracked files, matching the existing evidence collector.
- Re-running `init` refuses to overwrite an existing policy unless `--force` is passed.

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
5. Binds results to the exact revision and evaluates the candidate policy.
6. Persists a private ledger keyed by task, model, policy version, and trusted rule IDs.
7. Returns JSON with `action` (`approve`, `review`, or `block`), risk, per-check and per-criterion issues, and concrete `next_actions`.

## Retry behavior

- An identical normalized submission (same revision, evidence, checks, rules, policy, model, authorization) reuses its stored result without re-evaluation.
- An unresolved attempt counter follows the **task** (plus model, policy version, and required rule IDs) until a genuine approval resets it. Changing the code slightly does not silently reset the retry budget.
- After three substantive unresolved evaluations, the runner returns a concrete blocker with outstanding codes and a next action; identical resubmissions reuse that blocker.

## What it does not do

- It does **not** perform model-based focused review for moderate-risk work; those cases return `review` with instructions.
- It does **not** judge semantic criteria beyond the deterministic checks the owner binds to them.
- It does **not** issue strict receipts, edit Backlog tasks, or activate candidate enforcement.
- High and critical risk still require strict review plus human authorization bound to the exact diff; task completion never authorizes deployment or privileged operations.
