# Shadow evaluation for the advisory completion runner

This is a bounded, opt-in evaluation of the candidate completion runner. It runs **alongside** the normal strict gate and never changes a gate result, Backlog status, receipt, or blocking behavior. The strict `secondjudge_gate` receipt or an explicit owner override remains the only completion authority.

## What it records

When enabled, both the Codex and OpenCode completion-gate hooks wait for nothing: after a `secondjudge_gate` result they launch a detached `secondjudge-mcp completion shadow` process. That process runs the owner-policy runner for the current repository and appends one small record to the audit JSONL already used by that client:

- `shadow_result`: candidate action and risk, exact revision digests, comparison with the strict gate result, check/criterion issue codes, model-review status/confidence, cache reuse, retry count, corrections offered, and a short record id.
- `shadow_error`: a sanitized error such as `policy_missing` when the repository has no private policy.
- `shadow_feedback`: a human verdict linked to a `shadow_result` id.

Records never include the raw prompt, patch, model answers or repository file contents. Next-action text is length-limited and redacted. If shadow launching or evaluation fails, the gate hook continues exactly as before.

## Enable locally

Create a policy for the repository you want to observe. Policy state lives outside the repository. See [COMPLETION-RUNNER.md](COMPLETION-RUNNER.md).

```powershell
secondjudge-mcp completion init C:\work\my-project C:\private\policy.json
```

Set the opt-in flag and restart the client so its hook process inherits it:

```powershell
$env:SECONDJUDGE_COMPLETION_SHADOW = "1"
```

- **Codex** uses the audit file in `~/.codex` or `SECONDJUDGE_GATE_HOME`.
- **OpenCode** uses `~/.config/opencode/secondjudge-audit.jsonl`.
- The CLI is resolved from the installed package. If the plugin is a standalone copy and cannot find it, set `SECONDJUDGE_COMPLETION_CLI` to the absolute path of `dist/index.js`.
- Unset or set `SECONDJUDGE_COMPLETION_SHADOW=0` to stop launching shadow runs. Existing records remain readable.

The hooks only launch after a strict **gate** result, not after `verify`, `decide`, or ordinary tool activity. No repository is evaluated until its owner has created a private policy, and model calls follow that policy's `model_review` flags.

## Read the report

```powershell
secondjudge-mcp completion shadow-report --audit C:\Users\you\.codex\secondjudge-audit.jsonl --out C:\private\shadow-report.json
# OpenCode
secondjudge-mcp completion shadow-report --audit C:\Users\you\.config\opencode\secondjudge-audit.jsonl --out C:\private\shadow-report-opencode.json
```

The report separates:

- candidate approve/review/block counts by client, risk and comparison;
- model calls, cached reuses, retry evaluations, retry-capped runs, malformed answers and unavailable reviews;
- disagreements: candidate approves while strict holds, and candidate holds while strict accepts;
- likely recoveries, confirmed correct approvals/holds, confirmed false approvals/holds;
- corrections offered, useful corrections, resolved-after-correction and not-resolved feedback;
- later approvals on the same task after a block or review.

Records are private evaluation data, not a public benchmark. A candidate approval is not proof the work is correct; confirm suspected outcomes in your review.

## Record human feedback

Link a verdict to a record id from the report:

```powershell
secondjudge-mcp completion shadow-feedback --audit <audit.jsonl> --id <shadow-id> --verdict false_hold --note "The change was complete; review failed because the criterion was ambiguous."
```

Verdicts:

- `false_approval` or `false_hold` for a confirmed wrong candidate decision;
- `correct_approval` or `correct_hold` for a confirmed right decision;
- `correction_useful` when the next-action guidance helped;
- `resolved_after_correction` or `not_resolved` for whether the agent fixed the issue after guidance;
- `other`.

The latest feedback for each record id is what the report counts.

## Suggested stopping window

Collect normal development sessions from both clients for **five days or 30-50 evaluated tasks, whichever comes first**, then stop and review the report once. This is a practical review window, not a statistically validated threshold.

At the window end, choose one of **adopt**, **refine**, or **pause**:

- **Adopt:** genuine defects are caught and unnecessary holds decrease; consider a gradual, explicitly gated rollout.
- **Refine:** correct work is often held, or broken work receives candidate approval; fix that recurring cause and add a focused check before enforcing anything.
- **Pause:** usage or evidence is insufficient, or improvement is only marginal; keep the runner advisory and stop investing for now.

Do not chase a particular review score by repeatedly restructuring working code. Use live evidence and human feedback to decide what to change next.
