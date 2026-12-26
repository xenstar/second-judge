# Second Judge completion gate and Task Guard for Codex

Optional Codex plugin and hooks that bring the OpenCode completion gate and
advisory Task Guard to Codex. It bundles the Second Judge skill and hooks only:
**no MCP server**, so your existing single `secondjudge` MCP registration stays
the one server.
The package carries a portable root `plugin.json` that declares its hooks under
`extensions.com.openai.hooks`; Codex discovers the bundled skill from the fixed
`skills/` directory. A synchronized `.codex-plugin/plugin.json` overlay remains
for older Codex clients that need the legacy manifest.
The approved Second Judge mark is packaged as the plugin logo and composer icon
for Codex surfaces that render plugin identity.

## What it does

- **PreToolUse** blocks `backlog task edit <ID> -s/--status Done` (and other
  Backlog status flags) when the task file has no accepted `secondjudge_gate`
  receipt. The denial message tells the agent to run `secondjudge_gate` first,
  append the accepted receipt to the task, and only then mark Done. A clear
  operator override such as `Operator override: user explicitly authorized
  completion.` is also accepted when the user explicitly authorizes completion
  despite an unresolved gate; it is recorded as `operator_override`, never as
  an accepted gate receipt, and the agent must not add it on its own initiative.
- **PostToolUse** tracks per-session edits and `secondjudge_*` calls in
  `~/.codex/secondjudge-gate/sessions/<session>.json`. Edit/write/patch/
  apply_patch tools and mutating shell commands mark the session dirty; any
  `secondjudge_*` MCP call counts as Second Judge usage, but only the
  adjudicative `secondjudge_gate`, `secondjudge_verify`, and
  `secondjudge_review` calls clear the unjudged flag. Utility tools such as
  `secondjudge_find` or `secondjudge_classify` do not. Matching handles plain
  names, `functions.` prefixes, standard `mcp__secondjudge__<tool>` names, and
  Codex's concatenated `mcp__secondjudgesecondjudge_<tool>` event names. After
  `backlog init` it injects the default Definition of Done gate item into the
  project's Backlog config.
- **Task Guard (on by default)** mirrors the OpenCode advisory guard. The
  latest substantive `UserPromptSubmit` prompt becomes the session objective;
  a short follow-up such as "continue" keeps it, and a new substantive prompt
  redirects it and resets progress history. `PostToolUse` observes each tool
  result and persists bounded per-session state under
  `~/.codex/secondjudge-gate/task-guard/<session>.json` so separate hook
  processes share the same progress, warnings, and drift budget.
- **Local advisories** are delivered immediately as supported
  `PostToolUse` `hookSpecificOutput.additionalContext`: three identical
  failing observations or a repeating 2/3-step action cycle raise one
  `[Second Judge Task Guard]` warning per anomaly epoch. A warning is marked
  delivered only when that context is returned. The next six observations track
  recovery: a successful corrective edit/write/patch/shell action followed by a
  successful retry of the warned anomaly records `recovered`; repeated anomalies
  record `continued_loop`; an unrelated success never proves recovery.
- **Capped Jev drift checks** run at the 5th, 12th, 24th and 40th observed tool
  step and on local anomalies when `OPENROUTER_API_KEY` is configured. They send
  only the compact redacted objective and last six observation signatures to
  the pinned `typesafe/jev-1.16-20261216` model (override with
  `SECONDJUDGE_TASK_GUARD_MODEL` for an explicit experiment) and share one
  per-session budget; failures and exhausted budgets never fabricate advice.
- **UserPromptSubmit** also injects a completion reminder into the next prompt
  context when files or commands changed since the last adjudicative
  `secondjudge_gate`, `secondjudge_verify`, or `secondjudge_review` call.
- **Stop** closes open Task Guard warnings as `inconclusive`, appends an audit
  record, and shows an advisory completion reminder (`systemMessage`) by
  default when the session is dirty and unjudged. Set
  `SECONDJUDGE_GATE_STRICT=1` to return `decision: "block"` with a reason
  instead; the hook never blocks while `stop_hook_active` is true, so it cannot
  loop.
- **Audit** appends `judge_call`, `blocked`, `operator_override`, `dod_injected`, `stop`, `error`,
  and `task_guard_*` records to `~/.codex/secondjudge-audit.jsonl` (one rotated
  `.1` backup once the file reaches 5 MB). The existing
  `examples/opencode-gate/task-guard-report.js --file <audit>` reports local
  warning outcomes without extra setup.

Hooks fail open. Unexpected errors or invalid payloads leave stdout empty and
exit 0 so Codex's own approval flow continues. Only an explicit Backlog Done
edit without an accepted receipt or explicit operator override is denied.

## Install

From GitHub:

```powershell
codex plugin marketplace add xenstar/second-judge
codex plugin add secondjudge@second-judge
```

From a local checkout (replace the path with your checkout root):

```powershell
codex plugin marketplace add E:\AI Projects\OpenCode\JevMCP
codex plugin add secondjudge@second-judge
```

Restart Codex, then review and trust the four hooks in `/hooks`. Codex requires
trust for new or changed hooks and asks again after the hook command changes.

## Keep one MCP server

This plugin does not register an MCP server. Install the Second Judge MCP
server with the normal [Codex guide](../../docs/install/codex.md) and confirm
`codex mcp list` shows exactly one `secondjudge` entry. Do not add a second
stdio or HTTP registration.

## Verify

1. Start a new Codex session in a project with Backlog.md tasks.
2. Use an edit tool in the session, then send another prompt. The next prompt
   receives the `[Second Judge]` reminder until an adjudicative
   `secondjudge_gate`, `secondjudge_verify`, or `secondjudge_review` tool runs;
   utility `secondjudge_*` calls do not clear it.
3. Try `backlog task edit JM-1 -s Done` for a task without an accepted gate
   receipt or operator override. PreToolUse denies it with the gate instructions.
4. Append an accepted receipt (or run the gate and record its approved
   receipt), then retry the Done edit; it proceeds.
5. To exercise Task Guard locally, send a prompt that states the objective,
   then run the same failing shell command three times. The third PostToolUse
   should inject a `[Second Judge Task Guard]` advisory; follow it with a
   corrective edit and a successful retry to record a recovered outcome.
6. Check `~/.codex/secondjudge-audit.jsonl` for `blocked`, `judge_call`,
   `stop`, and `task_guard_*` records. Summarize the log with:

```powershell
node examples\opencode-gate\task-guard-report.js --file "$env:USERPROFILE\.codex\secondjudge-audit.jsonl"
```

Offline tests live in `test/codex-gate.test.mjs` and
`test/codex-task-guard.test.mjs` and run as part of `npm test`.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `SECONDJUDGE_GATE_STRICT` | unset | `1` or `true` turns the Stop advisory reminder into a `decision: "block"` (still skipped when `stop_hook_active` is true). |
| `SECONDJUDGE_GATE_HOME` | `~/.codex` | Override where `secondjudge-audit.jsonl`, `secondjudge-gate/sessions/`, and `secondjudge-gate/task-guard/` are written (useful for tests or isolated profiles). |
| `SECONDJUDGE_TASK_GUARD` | on | `0`, `false`, `off`, or `no` disables Task Guard; the completion gate still works. |
| `SECONDJUDGE_TASK_GUARD_DRIFT` | on | `0`, `false`, `off`, or `no` keeps local Task Guard advisories but disables model-backed drift checks. |
| `OPENROUTER_API_KEY` | unset | Enables live capped Jev drift checks when present; without it Task Guard stays local-only. |
| `SECONDJUDGE_TASK_GUARD_MODEL` | `typesafe/jev-1.16-20261216` | Override the drift model for an explicit experiment. |
| `SECONDJUDGE_TASK_GUARD_MAX_REQUESTS` | `4` | Cumulative drift request cap per session. |
| `SECONDJUDGE_TASK_GUARD_MAX_TOKENS` | `4000` | Cumulative drift token cap per session (including retries and failures). |
| `SECONDJUDGE_TASK_GUARD_MAX_LATENCY_MS` | `3000` | Cumulative drift latency cap per session. |
| `SECONDJUDGE_TASK_GUARD_MAX_ATTEMPTS` | `2` | Attempts per drift check. |
| `SECONDJUDGE_TASK_GUARD_REQUEST_TIMEOUT_MS` | `8000` | Per-request timeout for drift transport. |
| `SECONDJUDGE_OPENROUTER_BASE_URL` | `https://openrouter.ai/api` | Override the OpenRouter-compatible decisions endpoint. |

## Limits

- Detection is heuristic: it checks Backlog CLI status edits run through shell
  tools and tracks edit/write/patch/apply_patch tools plus common mutating shell
  commands. A custom tool or unusual command shape may not be tracked.
- The gate enforces Backlog.md Done transitions. Other completion claims rely
  on the agent rule in `AGENTS.md`, the skill, and `secondjudge_gate` /
  `secondjudge_verify` themselves.
- Task Guard is advisory only and never executes corrections or blocks work. Its
  local detector is heuristic and sees tool calls routed through Codex hooks,
  not direct edits or external terminals. Persistent state is JSON per Codex
  session; deleting the session file resets the guard.
- Hook trust is Codex-managed. A denied prompt or untrusted hook is outside the
  plugin's control.
