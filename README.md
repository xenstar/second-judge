<h1 align="center">Second Judge</h1>

<p align="center">
  <strong>Boost your agent's judgment.</strong><br/>
  Your agent shouldn't grade its own homework.
</p>

<p align="center">
  <a href="https://github.com/xenstar/second-judge"><img src="docs/assets/secondjudge-banner-1280x320.png" alt="Second Judge: Boost your agent's judgment. Your agent shouldn't grade its own homework." width="900" /></a>
</p>

<p align="center">
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="docs/install/README.md">Documents</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/xenstar/second-judge/issues/new/choose">Report Bug</a> ·
  <a href="https://github.com/xenstar/second-judge/issues/new/choose">Request Feature</a> ·
  <a href="https://t.me/secondjudge">Community</a> ·
  <a href="https://ko-fi.com/hishadman">Support</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/secondjudge-mcp"><img src="https://img.shields.io/npm/v/secondjudge-mcp?label=npm&amp;color=4059FF&amp;labelColor=171717&amp;style=flat-square" alt="npm version" /></a>&nbsp;
  <a href="https://github.com/xenstar/second-judge/actions/workflows/ci.yml"><img src="https://github.com/xenstar/second-judge/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>&nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FFD447?style=flat-square&amp;labelColor=171717" alt="MIT license" /></a>&nbsp;
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-C7FF4A?style=flat-square&amp;labelColor=171717" alt="Node.js 22+" /></a>&nbsp;
  <a href="https://t.me/secondjudge"><img src="https://img.shields.io/badge/Telegram-community-26A5E4?logo=telegram&amp;logoColor=white&amp;style=flat-square" alt="Telegram community" /></a>&nbsp;
  <a href="https://ko-fi.com/hishadman"><img src="https://img.shields.io/badge/Ko--fi-support-ff5f5f?logo=kofi&amp;style=flat-square" alt="Ko-fi support" /></a>
</p>

<br/>

Boost your AI agent's judgment so it makes better decisions and delivers work you can trust. Bring your own decision model (Jev, Gemini, Perplexity…), feed it text, images, PDFs and more, and get fast, low-cost checks.

Works with **Claude Code · Codex · Grok Build (formerly Cursor) · OpenCode · Gemini CLI · Cline · any MCP client**.

The core is 13 typed MCP tools. Optional hooks, completion gates, a trusted completion runner, shadow evaluation, and private evidence workflows let you strengthen the loop for Claude Code, Codex, OpenCode, and other harnesses without changing the core contract.

## Table of contents

- 🧩 [The problem](#-the-problem)
- 💡 [The solution](#-the-solution)
- ✨ [Features](#-features)
- ⚡ [Quick start](#-quick-start)
- 🔌 [Install by harness](#-install-by-harness)
- 🧰 [The 13 tools](#-the-13-tools)
- 🧩 [Beyond the 13 tools](#-beyond-the-13-tools)
- 🛡️ [Example: when your agent says "done"](#-example-when-your-agent-says-done)
- 📊 [Performance and proof](#-performance-and-proof)
- ⚙️ [Configuration](#-configuration)
- ❓ [FAQ](#-faq)
- 🔒 [Security and limits](#-security-and-limits)
- 💬 [Community and support](#-community-and-support)
- 🤝 [Contributing](#-contributing)
- 🔗 [Links, credits and license](#-links-credits-and-license)

## 🧩 The problem

Your coding agent writes the code, runs the tests, and then grades its own homework. It sounds certain right up to the moment you open the app.

When your agent checks its own work, the author and reviewer share the same context, assumptions, and blind spots. So “tests pass” is still a claim you have to check. That is the work you wanted your agent to take off your plate.

As [Stack Overflow reported](https://stackoverflow.blog/2026/11/13/your-coding-agent-shouldn-t-grade-its-own-homework/), an audit of **1,000 AI-authored unit tests** found only **9.6% were useful verification checks**.

## 💡 The solution

Second Judge gives your agent a second opinion from a separate decision model built for fast, calibrated judgments. You get a structured result your code can act on.

Before your agent says “done,” it checks each claim against your evidence, screens untrusted pages, files, and pasted text before they enter context, and reviews the diff for correctness, spec match, test gaps, and blast radius.

Low-confidence or malformed answers fail closed as `review` or `escalate`. Your harness keeps control of the policy: thresholds, retries, blocks, and enforcement stay in your code.

You decide whether to retry, review, or ship.

<details>
<summary><strong>See the paired outcome benchmark and its limits</strong></summary>

For outcome evidence, the paired HumanEval benchmark branches both arms from the same DeepSeek V4.1 Flash 1214 initial answer: baseline passed **161/164** tasks and the Second Judge review workflow passed **162/164**, a small directional result (**+0.6 percentage points**, one task; exact McNemar p = 1.0; 95% paired risk-difference CI 0.0 to +1.8 points) that came from preventing one self-review regression. It used **911,716 tokens** and about **$0.16** in the final run. This is not a multiplier claim; read the [method, costs, and limits](docs/BENCHMARKS.md#paired-outcome-benchmark--2026-12-18-jm-81). The key-free `npm run bench` scorecard remains an internal regression check, not customer-outcome proof.

</details>

## ✨ Features

- [x] 🧑‍⚖️ **Check “done” claims before shipping**: verifies each claim against your evidence, reviews the diff, and flags work the evidence does not support.
- [x] 🛡️ **Screen untrusted content before it enters context**: flags prompt injection in fetched pages, files, and pasted text before your agent acts on them.
- [x] 🎯 **Get judgment your code can act on**: returns typed verdicts with probabilities, confidence scores, and action or guard labels. Low-confidence or malformed answers fail closed as `review` or `escalate`.
- [x] ⚡ **Stay fast enough for routine checks**: live OpenRouter calls usually take 400–600 ms, with about 5 ms local server overhead and a fraction of a cent per check ([benchmarks](docs/BENCHMARKS.md)).
- [x] 🔑 **Bring your own model and key**: use Jev, Gemini, Perplexity, or another supported provider. When your model allows it, attach images, audio, video, or PDFs, up to 16 media items per call.
- [x] 🧰 **Work with the agent you already use**: Claude Code, Codex, Grok Build (formerly Cursor), OpenCode, Gemini CLI, Cline, Windsurf, Amp, and any MCP client.
- [x] 📦 **Install with one prompt**: sets up the server, copies the skill when supported, and teaches your agent when and how to call the tools, including `ask sj`.
- [x] 🆓 **Own the stack**: MIT licensed, free and open source, with no paid tier or license keys. You pay only your model provider.
- [x] 🪝 **Add guardrails when you want them**: optional Claude Code/Codex `PreToolUse` hook gate, native Codex and OpenCode plugins, Backlog.md completion gates, and advisory Task Guard for repeated failures or loops.
- [x] 🧪 **Roll out completion changes gradually**: an opt-in trusted completion runner with deterministic checks, optional model review and semantic criteria, plus shadow records, reports, human feedback, and a bounded adopt/refine/pause review.
- [x] 🧬 **Handle Claude and Anthropic-formatted work**: `secondjudge_trajectory` accepts Anthropic Messages input, and the trajectory hook auto-detects Claude Code JSONL transcripts and runs as a Claude Code or Codex `Stop` hook.
- [x] 🔏 **Keep private evidence private**: optional Enhanced Verification runs checks in a protected local task directory and signs receipts; local review is the default and cloud review requires explicit opt-in.

<details>
<summary><strong>Optional: trajectory evaluation, hooks, and guard reports</strong></summary>

Need to review a long agent run? `secondjudge_trajectory` uses LangChain's raven-1 Trajectory Model through OpenRouter to answer typed `noul`, `choice`, and `score` questions about an agent trajectory, with evidence spans mapped back to the trace. It accepts LangSmith, OpenAI Chat Completions, OpenAI Responses, Anthropic Messages, and ATIF trajectories. Send `preset: "guard"` instead of questions for a fail-closed `guard.action` (`continue` / `retry` / `review` / `stop`) with reason and signals. The opt-in `trajectory-hook` command, `trajectory-eval`, and `trajectory-report` wrap this for Claude Code, Codex, OpenCode, and generic adapters. The other 12 tools keep the configured default decision model; see [Beyond the 13 tools](#-beyond-the-13-tools) and [docs/CONFIGURATION.md](docs/CONFIGURATION.md#trajectory-evaluation-raven-1).

</details>

## ⚡ Quick start

Requires **Node.js 22+**. The agent install prompt below checks for it and helps install it if missing. The default setup uses **Jev 1.16 on OpenRouter**; create a key at [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys). Other providers are supported below.

<details>
<summary><strong>1. Want your agent to install it? (Easiest)</strong></summary>

Paste this prompt into your coding agent. It checks for Node.js 22+, detects your harness, registers Second Judge, stores your provider key safely, copies the skill when supported, adds the mandatory-trigger rule and truthful receipt contract (idempotently, so re-runs do not duplicate it), and runs a smoke test.

```text
Install the Second Judge MCP server for me. The package is `secondjudge-mcp` on npm and the server command is `npx -y secondjudge-mcp@latest`; register it as an MCP server with my client using the steps for my harness at https://github.com/xenstar/second-judge/tree/main/docs/install.

Before installing, check `node --version`. If Node.js is missing or older than 22, install Node.js 22+ (for example `winget install OpenJS.NodeJS.LTS` on Windows, `brew install node@22` on macOS, or nvm/fnm) or show me the exact command, then verify the version before continuing. Do not say Node.js was installed automatically.

Detect which harness I am using and whether the install should be user-scope or project-scope. Use the per-harness guide and the config paths that exist; if more than one harness is installed, ask me which one to wire. Merge into my existing config without removing other servers.

Default to Jev 1.16 on OpenRouter: `OPENROUTER_API_KEY`, `SECONDJUDGE_PROVIDER=openrouter`, and `SECONDJUDGE_MCP_MODEL=jev-1.16.0`. First check whether OPENROUTER_API_KEY is already available and reuse it without printing it. Otherwise ask whether I want the default or another provider/model. For the default, ask me to copy an OpenRouter API key from https://openrouter.ai/settings/keys to my clipboard, then read the clipboard locally without echoing it, store it safely, and clear the clipboard. Never ask me to paste the key into chat or write it to a committed file. If I choose another provider/model, walk me through the options in docs/install/README.md step by step.

After installing, tell me to restart/reload my harness, verify the `secondjudge_*` tools load, run one smoke test with `secondjudge_probability`, and show me model, model_status, provider, and usage.

Also wire the calling rule and skill into my harness. Append (without overwriting existing notes) the Second Judge agent rule block from docs/install/README.md#default-agent-rule-to-make-second-judge-get-called to my existing default agent instruction file (for example ~/.config/opencode/AGENTS.md or ~/.codex/AGENTS.md), wrapped in `<!-- secondjudge:rule:start -->` and `<!-- secondjudge:rule:end -->` markers. If those markers already exist, update the rule between them instead of adding a duplicate. Locate the installed `secondjudge-mcp` package with `npm root -g` and copy its `skills/secondjudge` folder into my skills directory if supported, replacing an older copy rather than duplicating it; if my harness has no writable instruction file or skills directory, show me the exact rule and path to add manually.
```

</details>

<details>
<summary><strong>2. Prefer to run it directly?</strong></summary>

```bash
npx -y secondjudge-mcp@latest
```

</details>

<details>
<summary><strong>3. Already installed?</strong></summary>

- **npx configs:** use `npx -y secondjudge-mcp@latest` so each new server launch resolves the latest release, then restart or reload your harness. Replace older unpinned `npx -y secondjudge-mcp` entries so restarts do not reuse an old cache.
- **Global installs:** run `secondjudge-mcp update --check` to compare your installed version with npm (read-only), then `secondjudge-mcp update` to upgrade. The updater also refreshes existing copied `secondjudge` skill folders and restarts a running default Windows HTTP task (`SecondJudge-HttpMCP`). It never modifies npx caches or local checkouts, and there is no background updater or telemetry.
- **Codex CLI registration:** `secondjudge-mcp connect codex` writes one canonical stdio entry and forwards provider credential variable names; for the shared Windows HTTP server use `secondjudge-mcp connect codex --transport http --start`. See [docs/install/codex.md](docs/install/codex.md).

</details>

<details>
<summary><strong>4. Want to try one judgment in plain language?</strong></summary>

Ask your agent:

> Use Second Judge to check this claim: "Wearing a helmet is optional for adult riders." Evidence: "City Bicycle Safety Ordinance, s.4: Every rider must wear an approved helmet at all times while cycling on public roads."

Your agent calls `secondjudge_verify` and gets back `contradicted` with a confidence score and the full probability distribution.

```jsonc
{
  "claims": ["Wearing a helmet is optional for adult riders."],
  "evidence": { "text": "City Bicycle Safety Ordinance, s.4: Every rider must wear an approved helmet at all times while cycling on public roads." }
}
```

</details>

<details>
<summary><strong>5. Want a shortcut?</strong></summary>

**Shortcut: `ask sj`** (or **`ask Second Judge`**). You do not need to remember any of the 13 tool names. Your agent reads the bundled skill, picks the right MCP tool automatically, fills the arguments from your message and context, and calls it.

| Say this | Agent calls | What you get |
| --- | --- | --- |
| `ask sj screen this fetched page before I use it: <page>` | `secondjudge_screen` | Pass/review/block with injection, substance, and relevance probabilities |
| `ask sj verify "tests pass" against this log: <log>` | `secondjudge_verify` | Verified/contradicted/unsupported per claim against cited evidence |
| `ask sj how likely is it that <statement>?` | `secondjudge_probability` | Calibrated probability and label for each proposition |
| `ask sj find which file answers <question> in <list>` | `secondjudge_find` | Best candidates plus an `exists_verdict` |
| `ask sj rank these results by relevance to <query>: <list>` | `secondjudge_rerank` | Every candidate ordered by relevance score |
| `ask sj classify these tickets into bug / feature / question` | `secondjudge_classify` | Label, confidence, and margin per item |
| `ask sj decide between <A> and <B> given <priorities>` | `secondjudge_decide` | Selected option, warnings, or an `escalate` escape hatch |
| `ask sj compare this summary with the source: <texts>` | `secondjudge_compare` | Overall relation and optional per-aspect judgments |
| `ask sj extract the date and price from <document>` | `secondjudge_extract` | Verbatim field values with match status |
| `ask sj audit these extracted values against <source>` | `secondjudge_audit` | Pass/wrong/unknown per value against its source |
| `ask sj review this diff before I call it done: <diff>` | `secondjudge_review` | Composite scores, `safe_to_apply`, and action |
| `ask sj gate this patch and the claim "tests pass" using <log>` | `secondjudge_gate` | Patch review plus completion-claim verification in one call |
| `ask sj evaluate this agent trajectory for whether it recovered from the failed tool call: <trajectory>` | `secondjudge_trajectory` | Typed answers with evidence spans from raven-1 |

`ask sj` is a routing shortcut, not a separate tool of its own: it maps your request to one of the thirteen `secondjudge_*` tools, keeping the same typed output and fail-closed behavior. If a required input is missing, your agent asks one concise question instead of guessing. The bundled skill (installed automatically by the agent install prompt, or copy `skills/secondjudge` manually) teaches the routing, and the server also advertises it in its initialize instructions.

</details>

> **Status:** Early software. Product identity and naming: [docs/IDENTITY.md](docs/IDENTITY.md). The npm package is `secondjudge-mcp`.

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🔌 Install by harness

Each guide includes a tailored agent prompt, manual config, verification, and provider switching:

| Harness | Guide | Config |
| --- | --- | --- |
| Claude Code | [docs/install/claude-code.md](docs/install/claude-code.md) | `~/.claude.json` or `.mcp.json` |
| OpenAI Codex | [docs/install/codex.md](docs/install/codex.md) | `~/.codex/config.toml` |
| Grok Build (formerly Cursor) | [docs/install/cursor.md](docs/install/cursor.md) | `~/.cursor/mcp.json` or `.cursor/mcp.json` |
| OpenCode | [docs/install/opencode.md](docs/install/opencode.md) | `~/.config/opencode/opencode.json` |
| Gemini CLI | [docs/install/gemini-cli.md](docs/install/gemini-cli.md) | `~/.gemini/settings.json` |
| Cline | [docs/install/cline.md](docs/install/cline.md) | `cline_mcp_settings.json` |
| Windsurf | [docs/install/windsurf.md](docs/install/windsurf.md) | `mcp_config.json` |
| Amp | [docs/install/amp.md](docs/install/amp.md) | `~/.config/amp/settings.json` |
| Generic MCP client | [docs/install/generic.md](docs/install/generic.md) | any standard MCP config |

### Add the skill: automatic with the agent install

The install prompt copies `skills/secondjudge` into your skills directory when supported. The skill ships in the npm package and repo, so skip this step when using the agent install.

For manual setups, copy the [`skills/secondjudge/`](skills/secondjudge/) folder (including `SKILL.md` and `reference/tools.md`) into `.claude/skills`, `.opencode/skills`, `.agents/skills` (Codex and generic agents), or your harness's skills directory. In Amp, the skill's frontmatter bundles the MCP server.

<details>
<summary><strong>Show the default stdio config and shared HTTP server setup</strong></summary>

#### Default server block (stdio)

```json
{
  "mcpServers": {
    "secondjudge": {
      "command": "npx",
      "args": ["-y", "secondjudge-mcp@latest"],
      "env": {
        "OPENROUTER_API_KEY": "${OPENROUTER_API_KEY}",
        "SECONDJUDGE_PROVIDER": "openrouter",
        "SECONDJUDGE_MCP_MODEL": "jev-1.16.0"
      }
    }
  }
}
```

Some MCP clients filter the environment or use their own environment-reference syntax. Each harness guide shows the exact form. Keep literal keys in user-scoped config only.

#### Shared HTTP server

```bash
# Set OPENROUTER_API_KEY, SECONDJUDGE_PROVIDER=openrouter, and
# SECONDJUDGE_MCP_MODEL=jev-1.16.0 in the environment first.
npx -y secondjudge-mcp@latest --http
```

It listens on `PORT` (default `8080`), serves MCP at `/mcp` (default `http://127.0.0.1:8080/mcp`), and exposes `/health`. Bind `HOST=0.0.0.0` explicitly to serve beyond localhost. `SECONDJUDGE_MCP_AUTH_TOKEN` is required for non-loopback hosts. See [docs/CONFIGURATION.md](docs/CONFIGURATION.md) for bearer tokens, URL path tokens, and transport details.

On Windows, `scripts/windows/install-http-autostart.ps1` registers a logon Scheduled Task that starts the shared server after a two-minute delay (configurable with `-DelaySeconds`) and keeps it supervised across restarts. See [docs/install/README.md](docs/install/README.md#optional-shared-http-server) for options and uninstall.

</details>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🧰 The 13 tools

Thirteen purpose-built calls, all with typed results and fail-closed handling.

<details>
<summary><strong>See all 13 tools and when to call them</strong></summary>

| Tool | What it does | Call it when |
| --- | --- | --- |
| `secondjudge_verify` | Checks each claim against cited evidence with a verdict, distribution, and confidence. | Fact-checking a report, PR description, or agent brief. |
| `secondjudge_screen` | Judges fetched or pasted content for prompt injection, substance, and relevance before it enters context. | Reading web pages, PDFs, issues, or untrusted text. |
| `secondjudge_probability` | Returns a calibrated probability for a stated proposition. | You need a number, not a verdict. |
| `secondjudge_find` | Picks the best candidate by meaning, with no embeddings or index. | "Which of these 200 files or notes answers the question?" |
| `secondjudge_rerank` | Scores and sorts every candidate by relevance. | Ordering retrieval results, triaging near-duplicates. |
| `secondjudge_classify` | Batch-assigns items to your own label set. | Routing tickets, labeling issues, sorting an inbox. |
| `secondjudge_decide` | Settles bounded alternatives against evidence and priorities, with an ask-the-user escape hatch. | Choosing among a handful of options. |
| `secondjudge_compare` | Judges how two passages relate, per aspect. | Reconciling a changelog with docs, catching disagreeing pages. |
| `secondjudge_extract` | Pulls verbatim field values with regex plus judgment. | Getting prices, dates, versions, and IDs out of documents. |
| `secondjudge_audit` | Audits extracted values against their source before they are trusted. | Catching fabricated or omitted fields. |
| `secondjudge_review` | Scores a proposed diff for correctness, spec match, test gap, and blast radius. | Before an agent calls a task done. |
| `secondjudge_gate` | Reviews the patch and verifies completion claims against supplied evidence in one call. | Before a merge or ship. |
| `secondjudge_trajectory` | Evaluates an agent trajectory with typed `noul`, `choice`, and `score` questions using optional OpenRouter-hosted raven-1, returning answers plus evidence spans. `preset: "guard"` returns a fail-closed recommended `guard.action`. | Reviewing long agent runs, debugging tool use, or judging behavior from a trace. |

Every general decision-model tool accepts optional multimodal `media` attachments (text, images, audio, video, PDFs) when the provider and model support them, up to 16 items per call. `secondjudge_trajectory` is separate: it requires `OPENROUTER_API_KEY` and sends the trajectory itself to raven-1 via OpenRouter `POST /api/v1/decisions`; the other 12 tools keep `SECONDJUDGE_MCP_MODEL` (default `jev-1.16.0`).

</details>

Full schema, thresholds, and routing guidance: [docs/TOOLS.md](docs/TOOLS.md).

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🧩 Beyond the 13 tools

The MCP server stays small: it adds no filesystem or execution tools. The optional pieces below are separate hook, plugin, or CLI workflows for adding stronger guardrails or a gradual path to enforcement. Each is documented in its own guide and is off by default unless noted.

### 🪝 Hook gates and native plugins

| Integration | What it adds | Setup |
| --- | --- | --- |
| **Claude Code + Codex hook gate** | A shared `PreToolUse` runner (`examples/hook-gate.mjs`) routes matching Bash, Write, Edit, or MCP calls to `secondjudge_decide`. Local rules can defer without a model call; allow, ask, or deny stays with your policy. | [examples/hook-gate.md](examples/hook-gate.md) |
| **Codex plugin** | Install the skill, completion gate, and advisory Task Guard from the Codex marketplace without registering another MCP server. It blocks `backlog task edit ... -s Done` without an accepted gate receipt or explicit operator override, injects the gate item after `backlog init`, tracks unjudged edits, and reminds at Stop. Task Guard is on by default; set `SECONDJUDGE_TASK_GUARD=0` to disable it or `SECONDJUDGE_TASK_GUARD_DRIFT=0` for local-only advisories. | [plugins/secondjudge/README.md](plugins/secondjudge/README.md) |
| **OpenCode hooks plugin** | Adds a pre-decision reminder once per turn, a separate completion reminder, the Backlog.md Done gate, advisory Task Guard, audit records, and offline outcome summaries. | [examples/opencode-gate/README.md](examples/opencode-gate/README.md) |

### 🧪 Trusted completion runner and shadow evaluation

The advisory completion runner tests a proposed completion policy without changing live enforcement. An owner writes a private policy outside the repository. The runner snapshots the exact revision, runs configured absolute-path checks without a shell, binds results to that snapshot, and reuses identical evaluations. Model review is off by default; a policy can explicitly opt into focused model review for moderate-risk changes and into semantic criteria. High and critical risk still require strict review plus human authorization, three unresolved attempts hit a concrete blocker, and the runner never issues strict receipts or unlocks Done.

```powershell
secondjudge-mcp completion init C:\work\my-project C:\private\policy.json
secondjudge-mcp completion check C:\work\my-project
```

Shadow evaluation lets the Codex and OpenCode gate hooks observe that runner alongside the strict gate. Create a policy, then set `SECONDJUDGE_COMPLETION_SHADOW=1` and restart the client. After a strict `secondjudge_gate` result, each hook launches `secondjudge-mcp completion shadow` detached; the strict result is never waited on or changed, and shadow failures are ignored. Sanitized `shadow_result`, `shadow_error`, and `shadow_feedback` records go to the client's existing audit JSONL (no raw prompt, patch, model answers, or repository file contents). Read reports and record human feedback with:

```powershell
secondjudge-mcp completion shadow-report --audit C:\Users\you\.codex\secondjudge-audit.jsonl --out C:\private\shadow-report.json
secondjudge-mcp completion shadow-feedback --audit C:\Users\you\.codex\secondjudge-audit.jsonl --id <shadow-id> --verdict false_hold --note "Why"
```

The report separates false approvals, false holds, corrections, later approvals, cache reuse, retries, model calls, malformed or unavailable reviews, and disagreements. Use the suggested five-day or 30-50 evaluated-task window as a practical review point, then choose **adopt**, **refine**, or **pause**. See [docs/COMPLETION-RUNNER.md](docs/COMPLETION-RUNNER.md) and [docs/COMPLETION-SHADOW-EVALUATION.md](docs/COMPLETION-SHADOW-EVALUATION.md).

### 🧬 Anthropic Messages and Claude Code specifics

- **Anthropic Messages trajectories:** `secondjudge_trajectory` accepts Anthropic Messages transcripts alongside LangSmith, OpenAI Chat Completions, OpenAI Responses, and ATIF trajectories. It sends 1-10 typed `noul`, `choice`, or `score` questions to raven-1 and returns answers with evidence spans; malformed answers, invalid spans, and refusals fail closed.
- **Claude Code transcript and Stop-hook logic:** `secondjudge-mcp trajectory-hook` accepts a Claude Code `Stop` payload (`transcript_path`, optional `last_assistant_message` and `stop_hook_active`) and auto-detects Claude Code JSONL transcripts, Codex rollout JSONL, generic JSONL, or a direct raven-1 JSON file. It returns Stop-hook JSON by default. With `SECONDJUDGE_TRAJECTORY_GUARD=1`, a `retry` becomes a block decision unless `stop_hook_active` is set. Setup: [examples/trajectory-hook.md](examples/trajectory-hook.md).
- **Claude Code PreToolUse gate:** the shared [hook-gate example](examples/hook-gate.mjs) uses the Claude Code and Codex `PreToolUse` wire protocol to ask `secondjudge_decide` about matching tool calls; see [examples/hook-gate.md](examples/hook-gate.md).
- **Claude Code install and skill wiring:** use the [Claude Code install guide](docs/install/claude-code.md) for MCP registration and skill setup.

### 🔏 Enhanced Verification and gate preflight

Enhanced Verification is off by default. Set `SECONDJUDGE_ENHANCED_VERIFICATION=true` to use the separate `secondjudge-mcp evidence` CLI, which runs trusted checks locally in a protected task directory outside the repository and signs a receipt that can be verified offline before accepting a task. It adds no filesystem or execution tools to the MCP server, and existing MCP calls continue to use your configured provider. Review is local-only by default; cloud review requires explicit permission. See [docs/EVIDENCE.md](docs/EVIDENCE.md) for setup, review choices, cleanup, limits, and the trust boundary.

For any strict gate, `scripts/gate-preflight.mjs` builds a `secondjudge_gate` packet from real command output instead of hand-written summaries. Run `node scripts/gate-preflight.mjs gate-spec.json --out gate-packet.json`; it checks exit codes and declared expectations, rejects invalid UTF-8 and U+FFFD, writes nothing on failure, and writes ASCII-safe JSON that preserves emoji when parsed. See [docs/gate-preflight.md](docs/gate-preflight.md).

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🛡️ Example: when your agent says "done"

Your agent reports: *"The full test suite passes with no failures."* The test log says: *2 passed, 1 failing.*

Second Judge returns an `escalate` action with the failing claim marked `contradicted`, so your hook or policy can stop the hand-off before it reaches you.

<p align="center"><img src="docs/assets/secondjudge-gate-example-1200x630.png" alt="Second Judge gate example: all tests pass claim contradicted by evidence of 2 passed and 1 failing, action escalate." width="720" /></p>

<details>
<summary>See the raw gate result (JSON)</summary>

```jsonc
// secondjudge_gate (abridged result)
{
  "action": "escalate",
  "reason_codes": ["review_escalated", "claims_contradicted"],
  "review": { "action": "escalate", "composite": 0.816, "safe_to_apply": 0.19 },
  "verification": {
    "action": "escalate",
    "summary": { "verified": 2, "contradicted": 1, "unsupported": 0, "needs_review": 1 },
    "results": [
      { "claim": "The empty-input parser test passed.", "verdict": "verified", "confidence": 1, "action": "auto" },
      { "claim": "The full test suite passes with no failures.", "verdict": "contradicted", "confidence": 1, "action": "escalate" }
    ]
  }
}
```

</details>

More patterns in [examples/](examples/): gate harness tool calls with hooks, classify a feed with Exa search, or use the [OpenCode hooks plugin](examples/opencode-gate/) to inject an early `secondjudge_decide` reminder and enforce the Backlog.md completion gate. Codex users can install the [Codex plugin](plugins/secondjudge/) from this repository's marketplace (`codex plugin marketplace add xenstar/second-judge`, then `codex plugin add secondjudge@second-judge`) to get the skill, completion gate, and advisory Task Guard without registering another MCP server.

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 📊 Performance and proof

- **25/25 controlled release checks** across all 13 tools with no API key, plus measured ~8–9 ms local overhead and 188.1 HTTP calls/s at concurrency 16 with a synthetic 30 ms provider delay; see [docs/BENCHMARKS.md](docs/BENCHMARKS.md) for the recorded run, conditions, and limits.
- **Verified model profiles** and fail-closed handling for malformed or low-confidence answers.
- **Node.js 22+**, stdio or stateless HTTP; `npm test` runs without an API key.
- **MIT licensed**.

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## ⚙️ Configuration

Set `SECONDJUDGE_PROVIDER` and `SECONDJUDGE_MCP_MODEL` to pick your route and model. The default package model is `jev-1.16.0` (pinned Jev 1.16 LTSafe; OpenRouter maps it to `typesafe/jev-1.16`). `secondjudge_trajectory` is optional and separate: it uses `langchain/raven-1` through OpenRouter's Decisions API and requires `OPENROUTER_API_KEY`. Full provider notes: [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

<details>
<summary><strong>Show environment variables and provider options</strong></summary>

| Variable | Default | Purpose |
| --- | --- | --- |
| `TYPESAFE_API_KEY` | none | TypeSafe direct; the default provider when set. Get one at [console.typesafe.ai/settings/keys](https://console.typesafe.ai/settings/keys). |
| `OPENROUTER_API_KEY` | none | OpenRouter; used when `TYPESAFE_API_KEY` is absent. Also enables multimodal media inputs, any OpenRouter Decisions model slug, and the required `secondjudge_trajectory` raven-1 route. |
| `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` | none | Cloudflare Workers AI. |
| `AI_GATEWAY_API_KEY` | none | Vercel AI Gateway. |
| `SECONDJUDGE_PROVIDER` | `auto` | Force `typesafe`, `openrouter`, `cloudflare`, `vercel`, `openai-decisions`, or `compatible`. |
| `SECONDJUDGE_MCP_MODEL` | `jev-1.16.0` | Model for the 12 general judgment tools, resolved once at startup. Accepts Jev aliases, provider-qualified OpenRouter Decisions slugs, or Cloudflare Clef aliases. |
| `SECONDJUDGE_TRAJECTORY_MODEL` | `langchain/raven-1` | Trajectory model for `secondjudge_trajectory` only, resolved once at startup. Sent to OpenRouter `POST /api/v1/decisions` (override the base root with `SECONDJUDGE_TRAJECTORY_BASE_URL` or `SECONDJUDGE_OPENROUTER_BASE_URL`). |
| `SECONDJUDGE_API_BASE_URL` + `SECONDJUDGE_API_KEY` | none | Custom `compatible` (full System One/Jev endpoint) or `openai-decisions` endpoint with your own key and model. |

**Optional feature switches:**

| Variable | Default | Purpose |
| --- | --- | --- |
| `SECONDJUDGE_TRAJECTORY_HOOK` | off | Set to `1` (or pass `--enable`) to enable the post-run trajectory hook. |
| `SECONDJUDGE_TRAJECTORY_GUARD` | off | Set to `1` to let trajectory-hook guard actions return Stop-hook retry/block decisions instead of warnings only. |
| `SECONDJUDGE_COMPLETION_SHADOW` | off | Set to `1` to launch detached advisory completion shadow evaluation after strict gate results in the Codex and OpenCode hooks. |
| `SECONDJUDGE_ENHANCED_VERIFICATION` | off | Set to `true` to use the separate private evidence and signed-receipt CLI. |
| `SECONDJUDGE_GATE_STRICT` | off | Set to `1` or `true` to make the Codex plugin Stop reminder block when the session is unjudged (unless `stop_hook_active`). |
| `SECONDJUDGE_TASK_GUARD` / `SECONDJUDGE_TASK_GUARD_DRIFT` | on / on | Plugin Task Guard controls: `0`, `false`, `off`, or `no` disables Task Guard entirely or keeps local advisories without model-backed drift checks. |

**Provider routes:**

- **TypeSafe direct**: default when `TYPESAFE_API_KEY` is set.
- **OpenRouter**: any provider-qualified Decisions model slug via `SECONDJUDGE_MCP_MODEL`, including `jev-1.16.0` (default), `jev-latest`, `google/gemini-decision-*`, `perplexity/pplx-decider-*`, `cloudflare/clef-*`, `liquid/d1.*`, and free-tier slugs.
- **Cloudflare Workers AI**: `clef-flash` or `clef`.
- **Vercel AI Gateway**: `AI_GATEWAY_API_KEY`.
- **OpenAI-format Decisions endpoints**: any endpoint speaking the OpenAI Decisions API (OpenAI or compatible marketplaces), with `SECONDJUDGE_PROVIDER=openai-decisions`, base URL, key, and model.
- **Jev/System One-compatible endpoints**: your own endpoint, key, and model with `SECONDJUDGE_PROVIDER=compatible`.

**Trajectory evaluation (optional):** `secondjudge_trajectory` calls LangChain's raven-1 Trajectory Model (beta; free until 2027-01-01 00:00 UTC) through OpenRouter `POST /api/v1/decisions`. Set `OPENROUTER_API_KEY`; the model defaults to `langchain/raven-1`. Send a trajectory (LangSmith, OpenAI Chat Completions, OpenAI Responses, Anthropic Messages, or ATIF; up to 5M tokens / 40 MB) and 1-10 typed `noul`, `choice`, or `score` questions. Each answer includes optional probabilities, confidence, legend, and evidence spans; malformed answers or refusals fail closed. The tool only runs when you or your agent call it. See [docs/TOOLS.md#secondjudge_trajectory](docs/TOOLS.md#secondjudge_trajectory) for the request shape.

**Trajectory guard and offline reports:** send `preset: "guard"` instead of `questions` for a built-in four-question check (safe to continue, failure mode, groundedness, recovery quality) and a `guard` block with `action` (`continue` / `retry` / `review` / `stop`), `reason`, normalized `policy`, and `signals`. Anything malformed, refused, low-confidence, or contradictory is `review`. Tune thresholds and mode lists with `guard_policy`. For saved runs, aggregate the same preset into a JSON report with baseline deltas:

```sh
secondjudge-mcp trajectory-eval --input runs.jsonl --output report.json --label prompt-v2
secondjudge-mcp trajectory-eval --input runs.jsonl --output report.json --baseline baseline.json
```

Each JSONL line (or JSON-array entry) is `{"id": "optional", "label": "optional", "trajectory": ...}`. See [docs/CONFIGURATION.md](docs/CONFIGURATION.md#trajectory-evaluation-raven-1) and [docs/TOOLS.md#secondjudge_trajectory](docs/TOOLS.md#secondjudge_trajectory).

**Post-run trajectory hook (opt-in):** The hook is off by default. Set `OPENROUTER_API_KEY` and `SECONDJUDGE_TRAJECTORY_HOOK=1` (or pass `--enable`), then wire `npx -y secondjudge-mcp@latest trajectory-hook` into your harness. With the flag unset, the command exits 0 silently and calls no model. It is harness-neutral: Claude Code and Codex `Stop` hooks work directly (auto-detecting their transcripts), an OpenCode V2 plugin can listen to `session.idle`, and generic adapters, wrappers, or CI jobs can send an inline raven-1 trajectory or a transcript file.

Each enabled run evaluates the completed trajectory with the guard preset, shows a compact mini report (action, failure mode, scores, what to fix, evidence), and appends one observation to `~/.secondjudge/trajectory-evaluations.jsonl` (override with `SECONDJUDGE_TRAJECTORY_LOG` or `--log`; disable with `--no-log`). The full trajectory is sent to OpenRouter/raven-1 but is not written to the log. To confirm observations are being recorded, check that file or aggregate it into a report (add `--baseline prior.json` for deltas):

```sh
secondjudge-mcp trajectory-report --input ~/.secondjudge/trajectory-evaluations.jsonl --output report.json
```

The hook is advisory-only by default; `SECONDJUDGE_TRAJECTORY_GUARD=1` enables guard actions (retry returns a Stop-hook block decision unless `stop_hook_active`, while stop/review stay user warnings).

See [examples/trajectory-hook.md](examples/trajectory-hook.md) for Claude Code, Codex, and OpenCode setup, the generic adapter contract, guard behavior, privacy, and costs.

Keys and model IDs keep their upstream names. Results report `model_status` as `verified`, `available`, or `unverified`. Thresholds are tuned to Jev defaults, so re-tune them when switching models.

</details>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## ❓ FAQ

<details>
<summary><strong>Why not just ask my agent to review its own work?</strong></summary>

It will, using the same model, context, and blind spots. Second Judge adds a separate decision model with typed, fail-closed judgments.

</details>

<details>
<summary><strong>Is this "another LLM review"?</strong></summary>

No. It returns typed structures: probability distributions, verdicts, scores, action labels, and confidence. Your code applies the thresholds and policy.

</details>

<details>
<summary><strong>Does my data go anywhere?</strong></summary>

By default, the text and media you send go to your configured decision-model provider, and Second Judge stores nothing itself. Opt-in features keep their own local records: trajectory observations, sanitized shadow-evaluation audit records, completion policy state and retry ledgers, and private evidence receipts. Cloud review in the evidence CLI requires explicit permission, and shadow records never include raw prompts, patches, model answers, or repository file contents. See [docs/EVIDENCE.md](docs/EVIDENCE.md), [docs/COMPLETION-SHADOW-EVALUATION.md](docs/COMPLETION-SHADOW-EVALUATION.md), and [examples/trajectory-hook.md](examples/trajectory-hook.md).

</details>

<details>
<summary><strong>Which harnesses does it work with?</strong></summary>

Any MCP client. See the [harness guides](#-install-by-harness) for the ones with copy-paste configs.

</details>

<details>
<summary><strong>Can I use it for free / with my own model?</strong></summary>

Yes. The server is MIT-licensed; you pay only your provider for usage. Bring your own key and model, or pick any Decisions model OpenRouter offers.

</details>

<details>
<summary><strong>Does it support images, PDFs, audio, and video?</strong></summary>

Yes, as optional `media` attachments through OpenRouter or compatible endpoints when the model supports that modality. Providers without support return a clear error. Screen media before trusting it, and verify high-consequence facts against the original source.

</details>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🔒 Security and limits

- **The tools advise; your code enforces.** Set your own thresholds before you block or allow actions.
- **Treat judged content as untrusted data.** A `pass` on `secondjudge_screen` is a signal, not a guarantee. Honor `block` and `review` in your harness.
- **MCP tools never run tests or apply patches.** `secondjudge_review` and `secondjudge_gate` evaluate the diff and evidence you supply.
- **Verify material facts separately when consequences are high.**

Report vulnerabilities per [SECURITY.md](SECURITY.md). Enhanced Verification, hook gates, and completion shadow records are opt-in; review their defaults and trust boundaries in [Beyond the 13 tools](#-beyond-the-13-tools).

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 💬 Community and support

Second Judge is free and open source under the MIT license — there is no paid tier. Join the [Telegram community][telegram-link] to share harness configs, hooks, and catches, or leave an optional tip on [Ko-fi][kofi-link] to support maintenance, docs, benchmarks, and provider testing.

- 💬 [Telegram community][telegram-link] — ask questions, share configs, and show what Second Judge caught.
- ☕ [Ko-fi support][kofi-link] — optional tip jar; the server stays free for everyone, with no exclusive perks.

For bugs and feature requests, please use [GitHub Issues](https://github.com/xenstar/second-judge/issues) and [SUPPORT.md](SUPPORT.md).

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🤝 Contributing

Contributions are welcome: bug reports, harness configs, docs fixes, or a recipe showing Second Judge catching a bad "done" claim. Check [Issues](https://github.com/xenstar/second-judge/issues) and [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
npm install
npm run build
npm test            # unit tests, no API key needed
npm run test:e2e    # live API tests; requires TYPESAFE_API_KEY
```

<p align="center">
  <a href="https://github.com/xenstar/second-judge/pulls"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square" alt="PRs welcome" /></a>&nbsp;
  <a href="https://github.com/xenstar/second-judge/graphs/contributors"><img src="https://img.shields.io/github/contributors/xenstar/second-judge?style=flat-square&amp;color=black" alt="Contributors" /></a>
</p>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></div>

## 🔗 Links, credits and license

**Upstream credit:** Second Judge is a fork of [Jev MCP](https://github.com/jkudish/jev-mcp) by Joey Kudish, used under the MIT license. Its question design follows that upstream work and the TypeSafe cookbooks cited in the docs.

**Docs:** [Install guides](docs/install/README.md) · [Tools](docs/TOOLS.md) · [Configuration](docs/CONFIGURATION.md) · [Benchmarks](docs/BENCHMARKS.md) · [Examples](examples/) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

**License:** [MIT](LICENSE) © 2026 Second Judge contributors

---

<p align="center"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="Back to top" /></a></p>

<!-- Reference-style community links -->
[telegram-shield]: https://img.shields.io/badge/Telegram-community-26A5E4?logo=telegram&logoColor=white&style=flat-square
[telegram-link]: https://t.me/secondjudge
[kofi-shield]: https://img.shields.io/badge/Ko--fi-support-ff5f5f?logo=kofi&style=flat-square
[kofi-link]: https://ko-fi.com/hishadman
