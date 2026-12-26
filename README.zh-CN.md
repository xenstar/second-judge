<h1 align="center">Second Judge</h1>

<p align="center">
  <strong>提升你的 agent 判断力。</strong><br/>
  别再让 agent 自己批改自己的作业。
</p>

<p align="center">
  <a href="https://github.com/xenstar/second-judge"><img src="docs/assets/secondjudge-banner-1280x320.png" alt="Second Judge：提升你的 agent 判断力，别再让 agent 自己批改自己的作业。" width="900" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="docs/install/README.md">文档</a> ·
  <a href="CHANGELOG.md">更新日志</a> ·
  <a href="https://github.com/xenstar/second-judge/issues/new/choose">报告 Bug</a> ·
  <a href="https://github.com/xenstar/second-judge/issues/new/choose">请求新功能</a> ·
  <a href="https://t.me/secondjudge">社区</a> ·
  <a href="https://ko-fi.com/hishadman">支持</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/secondjudge-mcp"><img src="https://img.shields.io/npm/v/secondjudge-mcp?label=npm&amp;color=4059FF&amp;labelColor=171717&amp;style=flat-square" alt="npm 版本" /></a>&nbsp;
  <a href="https://github.com/xenstar/second-judge/actions/workflows/ci.yml"><img src="https://github.com/xenstar/second-judge/actions/workflows/ci.yml/badge.svg" alt="CI 状态" /></a>&nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FFD447?style=flat-square&amp;labelColor=171717" alt="MIT 许可" /></a>&nbsp;
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-C7FF4A?style=flat-square&amp;labelColor=171717" alt="Node.js 22+" /></a>&nbsp;
  <a href="https://t.me/secondjudge"><img src="https://img.shields.io/badge/Telegram-community-26A5E4?logo=telegram&amp;logoColor=white&amp;style=flat-square" alt="Telegram 社区" /></a>&nbsp;
  <a href="https://ko-fi.com/hishadman"><img src="https://img.shields.io/badge/Ko--fi-support-ff5f5f?logo=kofi&amp;style=flat-square" alt="Ko-fi 支持" /></a>
</p>

<br/>

Second Judge 是为编程 agent 提供的独立判断层：**13 个带类型的 MCP 工具**，用于对照证据核查声明、在不可信内容进入上下文前进行筛查、审查工作，并可选地评估 agent 轨迹。

支持 **Claude Code · Codex · Grok Build（原 Cursor） · OpenCode · Gemini CLI · Cline · Windsurf · Amp · 任何 MCP 客户端**。

核心是 13 个带类型的 MCP 工具。可选 hook、完成门控、可信完成运行器、影子评估和私有证据流程，让你在不改变核心约定的前提下，为 Claude Code、Codex、OpenCode 和其他 harness 加强检查回路。

## 目录

- 🧩 [问题](#-问题)
- 💡 [解决方案](#-解决方案)
- ✨ [功能特性](#-功能特性)
- ⚡ [快速开始](#-快速开始)
- 🔌 [按 Harness 安装](#-按-harness-安装)
- 🧰 [13 个工具](#-13-个工具)
- 🧩 [13 个工具之外](#-13-个工具之外)
- 🛡️ [示例：当 agent 说“完成”时](#-示例当-agent-说完成时)
- 📊 [性能与实证](#-性能与实证)
- ⚙️ [配置](#-配置)
- ❓ [常见问题](#-常见问题)
- 🔒 [安全与限制](#-安全与限制)
- 💬 [社区与支持](#-社区与支持)
- 🤝 [贡献指南](#-贡献指南)
- 🔗 [链接、致谢与许可](#-链接致谢与许可)

## 🧩 问题

你的编程 agent 写代码、跑测试，然后自己批改自己的作业。直到你打开应用测试之前，它听起来都无比确定。

当你的 agent 自己检查结果时，作者和审查者共享同一份上下文、同一批假设和同样的盲区。所以，“测试通过”仍然是一个需要你核查的声明。而这本是你希望 agent 替你分担的工作。

正如 [Stack Overflow 的报告](https://stackoverflow.blog/2026/11/13/your-coding-agent-shouldn-t-grade-its-own-homework/) 所示，一项对 **1,000 个 AI 编写的单元测试**的审计发现，只有 **9.6% 是真正有用的验证检查**。

## 💡 解决方案

Second Judge 让独立决策模型为你的 agent 提供第二意见，判断快速且经过校准。你会得到一个代码可处理的结构化结果。

在 agent 说“完成”之前，它会对照你的证据核查每项声明，在页面、文件和粘贴文本进入上下文前筛查不可信内容，并审查 diff 的正确性、规范符合度、测试缺口和影响范围。

低置信度或格式异常的回答会以 `review` 或 `escalate` 失败关闭。你的 harness 仍然掌握策略：阈值、重试、阻断和执行都留在你的代码里。

你可以决定是重试、复查，还是交付。

<details>
<summary><strong>查看配对结果基准及其局限</strong></summary>

为了提供结果层面的证据，配对 HumanEval 基准从同一个 DeepSeek V4.1 Flash 1214 初始答案分成两组：基线通过了 **161/164** 项任务，采用 Second Judge 审查流程的一组通过了 **162/164** 项。这是一个幅度很小的方向性结果（**+0.6 个百分点**，多通过一项；精确 McNemar p = 1.0；95% 配对风险差置信区间 0.0 至 +1.8 个百分点），来自阻止了一次自我审查回归。最终运行消耗了 **911,716 个 token**，成本约 **$0.16**。这不是倍增器声明；请阅读[方法、成本与局限](docs/BENCHMARKS.md#paired-outcome-benchmark--2026-12-18-jm-81)。无需密钥的 `npm run bench` 记分卡仍是内部回归检查，不是客户结果证明。

</details>

## ✨ 功能特性

- [x] 🧑‍⚖️ **在交付前检查“完成”声明**：对照证据核查每项声明，审查 diff，并标出证据不支持的工作。
- [x] 🛡️ **在不可信内容进入上下文前完成筛查**：在 agent 使用抓取的页面、文件和粘贴文本前，标出其中的提示词注入。
- [x] 🎯 **得到代码可直接处理的判断**：返回类型化判定，并附带概率、置信度分数和 action 或 guard 标签。低置信度或格式异常的回答会以 `review` 或 `escalate` 失败关闭。
- [x] ⚡ **快到可以日常反复检查**：实际 OpenRouter 调用通常耗时 400–600 ms，本地服务器开销约 5 ms，每次检查成本不到一美分（[基准测试](docs/BENCHMARKS.md)）。
- [x] 🔑 **自带模型和 API key**：可使用 Jev、Gemini、Perplexity 或其他受支持的服务商。模型支持时，可附加图片、音频、视频或 PDF，每次调用最多 16 个媒体项。
- [x] 🧰 **适配你正在使用的 agent**：Claude Code、Codex、Grok Build（原 Cursor）、OpenCode、Gemini CLI、Cline、Windsurf、Amp，以及任何 MCP 客户端。
- [x] 📦 **一条提示词即可安装**：配置服务器，在支持时复制 skill，并教会你的 agent 何时以及如何调用每个工具，包括 `ask sj`。
- [x] 🆓 **掌控整套技术栈**：MIT 许可、免费开源，没有付费版，也没有许可证密钥。你只需向模型提供方付费。
- [x] 🪝 **需要时再加强约束**：可选的 Claude Code/Codex `PreToolUse` hook 门控、Codex 与 OpenCode 原生插件、Backlog.md 完成门控，以及针对重复失败或循环的顾问式 Task Guard。
- [x] 🧪 **逐步启用完成流程**：可选的受信任完成运行器，支持确定性检查、可选模型复核和语义验收标准；另附影子记录、报告、人工反馈以及采用/改进/暂停的分阶段评估流程。
- [x] 🧬 **处理 Claude 与 Anthropic 格式的工作**：`secondjudge_trajectory` 接受 Anthropic Messages 输入；轨迹 hook 可自动识别 Claude Code JSONL transcript，并可作为 Claude Code 或 Codex 的 `Stop` hook 运行。
- [x] 🔏 **让私有证据留在本地**：可选的 Enhanced Verification 在受保护的本地任务目录中运行检查并签署回执；默认仅本地复核，云端复核需要显式开启。

<details>
<summary><strong>可选：轨迹评估、hooks 与 guard 报告</strong></summary>

需要评估较长的 agent 运行？`secondjudge_trajectory` 通过 OpenRouter 调用 LangChain 的 raven-1 Trajectory Model，用带类型的 `noul`、`choice` 和 `score` 问题评估 agent 轨迹，并返回映射回轨迹的证据片段。它接受 LangSmith、OpenAI Chat Completions、OpenAI Responses、Anthropic Messages 和 ATIF 轨迹。传入 `preset: "guard"` 可获得带失败关闭的 `guard.action`（`continue` / `retry` / `review` / `stop`）、原因和信号。可选的 `trajectory-hook` 命令、`trajectory-eval` 和 `trajectory-report` 可将其接入 Claude Code、Codex、OpenCode 与通用适配器。其余 12 个工具继续使用配置的默认决策模型；参见 [13 个工具之外](#-13-个工具之外) 和 [docs/CONFIGURATION.md](docs/CONFIGURATION.md#trajectory-evaluation-raven-1)。

</details>

## ⚡ 快速开始

需要 **Node.js 22+**。下方 agent 安装提示词会检查它，并在缺失时帮助安装。默认配置使用 **OpenRouter 上的 Jev 1.16**；在 [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys) 创建密钥。下方也支持其他提供方。

<details>
<summary><strong>1. 想让 agent 帮你安装？（最简单）</strong></summary>

将这段提示词粘贴到你的编程 agent 中。它会检查 Node.js 22+、检测你的 harness、注册 Second Judge、安全保存你的提供方密钥、在受支持时复制 skill、幂等地添加强制触发规则与如实回执约定（重复运行不会重复添加），并运行冒烟测试。

```text
帮我在这个环境中安装 Second Judge MCP 服务器。npm 包名是 `secondjudge-mcp`，服务器命令是 `npx -y secondjudge-mcp@latest`；请按照 https://github.com/xenstar/second-judge/tree/main/docs/install 中针对我的 harness 的步骤，将它注册为 MCP 服务器。

安装前先检查 `node --version`。如果 Node.js 缺失或低于 22，请安装 Node.js 22+（例如 Windows 上的 `winget install OpenJS.NodeJS.LTS`、macOS 上的 `brew install node@22`，或 nvm/fnm），或者告诉我确切的命令，然后先确认版本再继续。不要声称 Node.js 是自动安装的。

检测我正在使用哪个 harness，以及应该安装到用户级还是项目级。使用对应 harness 的指南和实际存在的配置路径；如果安装了多个 harness，询问我要接入哪一个。合并到我的现有配置中，不要移除其他服务器。

默认使用 OpenRouter 上的 Jev 1.16：`OPENROUTER_API_KEY`、`SECONDJUDGE_PROVIDER=openrouter` 和 `SECONDJUDGE_MCP_MODEL=jev-1.16.0`。先检查 `OPENROUTER_API_KEY` 是否已经可用；如果可用就直接复用，不要打印它。否则询问我想要默认配置还是其他提供方/模型。如果选择默认配置，请让我从 https://openrouter.ai/settings/keys 复制 OpenRouter API 密钥到剪贴板，然后在本地读取剪贴板且不回显内容，将其安全存储，并清空剪贴板。绝不要让我把密钥粘贴到聊天中，也不要写入会被提交的文件。如果我选择其他提供方/模型，请按照 docs/install/README.md 中的选项逐步引导我。

安装完成后，提醒我重启/重新加载 harness，验证 `secondjudge_*` 工具已加载，使用 `secondjudge_probability` 运行一次冒烟测试，并展示 model、model_status、provider 和 usage。

另外，把调用规则和 skill 接入我的 harness。将 docs/install/README.md#default-agent-rule-to-make-second-judge-get-called 中的 Second Judge 强制触发规则与如实回执规则块追加（不要覆盖现有内容）到我现有的默认 agent 指令文件（例如 ~/.config/opencode/AGENTS.md 或 ~/.codex/AGENTS.md），并用 `<!-- secondjudge:rule:start -->` 和 `<!-- secondjudge:rule:end -->` 标记包裹。如果这些标记已经存在，就地更新标记之间的规则，不要重复添加。在受支持时把整个 skills/secondjudge 文件夹复制到我的 skills 目录，替换旧副本而不是重复复制；如果我的 harness 没有可写的指令文件或 skills 目录，请展示需要手动添加的确切规则和路径。
```

</details>

<details>
<summary><strong>2. 想直接运行？</strong></summary>

```bash
npx -y secondjudge-mcp@latest
```

</details>

<details>
<summary><strong>3. 已经安装过？</strong></summary>

- **npx 配置：** 使用 `npx -y secondjudge-mcp@latest`，让每次启动服务器都解析最新版本，然后重启或重新加载 harness。请更新旧的未固定版本 `npx -y secondjudge-mcp` 条目，避免重启继续使用旧缓存。
- **全局安装：** 先运行 `secondjudge-mcp update --check` 只读检查已安装版本与 npm 最新版本，再运行 `secondjudge-mcp update` 升级。更新程序还会刷新已复制的 `secondjudge` skill 文件夹，并重启正在运行的默认 Windows HTTP 任务（`SecondJudge-HttpMCP`）。它不会修改 npx 缓存或本地 checkout，也没有后台更新器或遥测。
- **Codex CLI 注册：** `secondjudge-mcp connect codex` 会写入一个规范的 stdio 条目，并按名称转发提供方凭据环境变量；共享 Windows HTTP 服务器请使用 `secondjudge-mcp connect codex --transport http --start`。详见 [docs/install/codex.md](docs/install/codex.md)。

</details>

<details>
<summary><strong>4. 想用自然语言试一次判断？</strong></summary>

这样问你的 agent：

> 使用 Second Judge 核查这个声明：“成年骑行者佩戴头盔是自愿的。”证据：“《城市自行车安全条例》第 4 条：所有骑行者骑行在公共道路上时必须始终佩戴经批准的头盔。”

你的 agent 会调用 `secondjudge_verify`，并得到 `contradicted`、置信度分数以及完整的概率分布。

```jsonc
{
  "claims": ["成年骑行者佩戴头盔是自愿的。"],
  "evidence": { "text": "《城市自行车安全条例》第 4 条：所有骑行者骑行在公共道路上时必须始终佩戴经批准的头盔。" }
}
```

</details>

<details>
<summary><strong>5. 想要更快的方式？</strong></summary>

你不需要记住这 13 个工具的名称。用 **`ask sj`**（或 **`ask Second Judge`**）开头描述你想判断的内容即可。你的 agent 会读取内置 skill，自动选择合适的 MCP 工具，从你的消息和上下文中填充参数并调用它。

| 你可以这样说 | Agent 调用 | 你会得到 |
| --- | --- | --- |
| `ask sj 在让我使用前筛查这个抓取到的页面：<page>` | `secondjudge_screen` | 通过/需复核/阻断，以及提示注入、内容实质性和相关性概率 |
| `ask sj 对照这段日志核查“测试通过”：<log>` | `secondjudge_verify` | 针对引用证据，逐条声明给出已证实/被反驳/无依据 |
| `ask sj <statement> 有多大可能？` | `secondjudge_probability` | 每个命题的校准概率和标签 |
| `ask sj 在 <list> 中找出哪个文件回答了 <question>` | `secondjudge_find` | 最佳候选以及 `exists_verdict` |
| `ask sj 按与 <query> 的相关性给这些结果排序：<list>` | `secondjudge_rerank` | 所有候选按相关性分数排序 |
| `ask sj 把这些工单分类为 bug / feature / question` | `secondjudge_classify` | 每项的标签、置信度和 margin |
| `ask sj 在给定 <priorities> 的情况下在 <A> 和 <B> 之间做决定` | `secondjudge_decide` | 选定选项、警告，或一个 `escalate` 逃生口 |
| `ask sj 将这段摘要与来源比较：<texts>` | `secondjudge_compare` | 总体关系以及可选的逐方面判断 |
| `ask sj 从 <document> 中抽取日期和价格` | `secondjudge_extract` | 原文字段值及匹配状态 |
| `ask sj 对照 <source> 审计这些抽取出的值` | `secondjudge_audit` | 每个值对照来源的通过/错误/未知 |
| `ask sj 在我宣布完成前审查这个 diff：<diff>` | `secondjudge_review` | 综合分数、`safe_to_apply` 和行动建议 |
| `ask sj 使用 <log> 对这个补丁和“测试通过”的声明进行门控` | `secondjudge_gate` | 一次调用完成补丁审查和完成声明验证 |
| `ask sj 评估这段 agent 轨迹，判断它是否从失败的工具调用中恢复：<trajectory>` | `secondjudge_trajectory` | raven-1 给出的带类型答案和证据片段 |

`ask sj` 是一种路由快捷方式，而不是一个独立工具：它把你的请求映射到 13 个 `secondjudge_*` 工具之一，保持相同的类型化输出和失败关闭行为。如果缺少必需输入，agent 会提出一个简洁的问题，而不是猜测。内置 skill（由 agent 安装提示词自动安装，或手动复制 `skills/secondjudge`）会教授路由方式，服务器也会在初始化说明中宣告它。

</details>

> **状态：** 早期软件。产品标识与命名：[docs/IDENTITY.md](docs/IDENTITY.md)。npm 包为 `secondjudge-mcp`。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🔌 按 Harness 安装

每份指南都包含针对性的 agent 提示词、手动配置、验证和提供方切换：

| Harness | 指南 | 配置 |
| --- | --- | --- |
| Claude Code | [docs/install/claude-code.md](docs/install/claude-code.md) | `~/.claude.json` 或 `.mcp.json` |
| OpenAI Codex | [docs/install/codex.md](docs/install/codex.md) | `~/.codex/config.toml` |
| Grok Build（原 Cursor） | [docs/install/cursor.md](docs/install/cursor.md) | `~/.cursor/mcp.json` 或 `.cursor/mcp.json` |
| OpenCode | [docs/install/opencode.md](docs/install/opencode.md) | `~/.config/opencode/opencode.json` |
| Gemini CLI | [docs/install/gemini-cli.md](docs/install/gemini-cli.md) | `~/.gemini/settings.json` |
| Cline | [docs/install/cline.md](docs/install/cline.md) | `cline_mcp_settings.json` |
| Windsurf | [docs/install/windsurf.md](docs/install/windsurf.md) | `mcp_config.json` |
| Amp | [docs/install/amp.md](docs/install/amp.md) | `~/.config/amp/settings.json` |
| 通用 MCP 客户端 | [docs/install/generic.md](docs/install/generic.md) | 任何标准 MCP 配置 |

### 自动添加 skill：随 agent 安装完成

安装提示词会在受支持时将 `skills/secondjudge` 复制到你的 skills 目录。该 skill 随 npm 包和仓库一同提供，因此使用 agent 安装时无需执行这一步。

手动配置时，复制 [`skills/secondjudge/`](skills/secondjudge/) 文件夹（包括 `SKILL.md` 和 `reference/tools.md`）到 `.claude/skills`、`.opencode/skills`、`.agents/skills`（Codex 和通用 agent）或你的 harness 的 skills 目录。在 Amp 中，该 skill 的 frontmatter 会打包 MCP 服务器。

<details>
<summary><strong>查看默认 stdio 配置和共享 HTTP 服务器配置</strong></summary>

#### 默认服务器配置块（stdio）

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

某些 MCP 客户端会过滤环境变量，或使用自己的环境变量引用语法。每份 harness 指南都会展示确切格式。请只在用户级配置中保留字面密钥。

#### 共享 HTTP 服务器

```bash
# 先在环境中设置 OPENROUTER_API_KEY、SECONDJUDGE_PROVIDER=openrouter 和
# SECONDJUDGE_MCP_MODEL=jev-1.16.0。
npx -y secondjudge-mcp@latest --http
```

它监听 `PORT`（默认 `8080`），在 `/mcp` 提供 MCP（默认 `http://127.0.0.1:8080/mcp`），并暴露 `/health`。如果要绑定到本机以外的地址，请显式设置 `HOST=0.0.0.0`。非回环主机需要 `SECONDJUDGE_MCP_AUTH_TOKEN`。关于 bearer token、URL path token 和传输细节，参见 [docs/CONFIGURATION.md](docs/CONFIGURATION.md)。

在 Windows 上，`scripts/windows/install-http-autostart.ps1` 会注册一个登录计划任务，在登录后延迟两分钟（可通过 `-DelaySeconds` 调整）启动共享服务器，并在重启后持续守护它。选项和卸载方法参见 [docs/install/README.md](docs/install/README.md#optional-shared-http-server)。

</details>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🧰 13 个工具

十三个专用调用，全部返回类型化结果并采用失败关闭处理。

<details>
<summary><strong>查看全部 13 个工具及适用场景</strong></summary>

| 工具 | 作用 | 何时调用 |
| --- | --- | --- |
| `secondjudge_verify` | 对照引用证据核查每项声明，给出判定、分布和置信度。 | 核查报告、PR 描述或 agent 简报中的事实。 |
| `secondjudge_screen` | 在抓取或粘贴的内容进入上下文前，判断其是否存在提示注入、内容实质和相关性。 | 阅读网页、PDF、issue 或不可信文本时。 |
| `secondjudge_probability` | 为给定命题返回校准后的概率。 | 当你需要一个数字而不是判定时。 |
| `secondjudge_find` | 按语义选择最佳候选，无需嵌入或索引。 | “这 200 个文件或笔记中，哪个能回答这个问题？” |
| `secondjudge_rerank` | 为每个候选按相关性评分并排序。 | 对检索结果排序、对近似重复项分类时。 |
| `secondjudge_classify` | 将条目批量分配到你自己的标签集合。 | 路由工单、标注 issue、整理收件箱。 |
| `secondjudge_decide` | 根据证据和优先级在有界备选项中做出决定，并提供询问用户的逃生口。 | 在少量选项之间做选择。 |
| `secondjudge_compare` | 按方面判断两段文本之间的关系。 | 核对更新日志与文档、发现相互矛盾的页面。 |
| `secondjudge_extract` | 结合正则和判断抽取原文字段值。 | 从文档中获取价格、日期、版本和 ID。 |
| `secondjudge_audit` | 在采信抽取的值之前对照其来源进行审计。 | 发现捏造或遗漏的字段。 |
| `secondjudge_review` | 为提议的 diff 在正确性、规范符合度、测试缺口和影响范围方面评分。 | agent 宣布任务完成之前。 |
| `secondjudge_gate` | 在一次调用中审查补丁并对照提供的证据验证完成声明。 | 合并或发布之前。 |
| `secondjudge_trajectory` | 使用可选的 OpenRouter 托管 raven-1，以带类型的 `noul`、`choice` 和 `score` 问题评估 agent 轨迹，返回答案和证据片段。`preset: "guard"` 返回带失败关闭的推荐 `guard.action`。 | 审查长 agent 运行、调试工具调用，或根据轨迹判断行为。 |

当提供方和模型支持时，每个通用决策模型工具都接受可选的 multimodal `media` 附件（文本、图像、音频、视频、PDF），每次调用最多 16 项。`secondjudge_trajectory` 是独立工具：它需要 `OPENROUTER_API_KEY`，并通过 OpenRouter `POST /api/v1/decisions` 将轨迹本身发送给 raven-1；其余 12 个工具继续使用 `SECONDJUDGE_MCP_MODEL`（默认 `jev-1.16.0`）。

</details>

完整 schema、阈值和路由指南：[docs/TOOLS.md](docs/TOOLS.md)。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🧩 13 个工具之外

MCP 服务器保持精简：它不添加任何文件系统或执行工具。下面这些可选组件是独立的 hook、插件或 CLI 流程，用来加强防护或逐步启用执行策略。每个组件都有自己的指南，除非特别说明，默认关闭。

### 🪝 Hook 门控与原生插件

| 集成 | 新增能力 | 配置 |
| --- | --- | --- |
| **Claude Code + Codex hook 门控** | 共享的 `PreToolUse` 运行器（`examples/hook-gate.mjs`）会把匹配的 Bash、Write、Edit 或 MCP 调用交给 `secondjudge_decide`。本地规则可先排除无需判断的调用，不产生模型费用；允许、询问或拒绝仍由你的策略决定。 | [examples/hook-gate.md](examples/hook-gate.md) |
| **Codex 插件** | 从 Codex marketplace 安装 skill、完成门控与顾问式 Task Guard，无需再注册一个 MCP 服务器。它会阻止没有已接受门控回执或显式操作员覆盖的 `backlog task edit ... -s Done`，在 `backlog init` 后注入门控条目，跟踪未判断的编辑，并在 Stop 时提醒。Task Guard 默认开启；设置 `SECONDJUDGE_TASK_GUARD=0` 可完全关闭，设置 `SECONDJUDGE_TASK_GUARD_DRIFT=0` 可保留仅本地建议。 | [plugins/secondjudge/README.md](plugins/secondjudge/README.md) |
| **OpenCode hooks 插件** | 增加每轮一次的决策前提醒、独立的完成提醒、Backlog.md Done 门控、顾问式 Task Guard、审计记录和离线结果汇总。 | [examples/opencode-gate/README.md](examples/opencode-gate/README.md) |

### 🧪 受信任完成运行器与影子评估

顾问式完成运行器可在不改变现行执行策略的情况下测试提出的完成策略。负责人在仓库外编写私有策略。运行器会快照精确版本，在不经过 shell 的情况下运行配置的绝对路径检查，将结果绑定到该快照，并复用完全相同的评估。模型复核默认关闭；策略可以显式启用针对中等风险改动的聚焦模型复核，以及语义验收标准。高风险和严重风险仍需严格复核加人工授权；三次未解决尝试会触发明确阻断；运行器从不签发严格回执，也不能解锁 Done。

```powershell
secondjudge-mcp completion init C:\work\my-project C:\private\policy.json
secondjudge-mcp completion check C:\work\my-project
```

影子评估让 Codex 与 OpenCode 的门控 hook 在严格门控并行观察该运行器。先创建策略，再设置 `SECONDJUDGE_COMPLETION_SHADOW=1` 并重启客户端。严格 `secondjudge_gate` 返回结果后，每个 hook 会分离启动 `secondjudge-mcp completion shadow`；它不等待、也不修改严格结果，影子失败会被忽略。脱敏的 `shadow_result`、`shadow_error` 和 `shadow_feedback` 记录写入客户端现有的审计 JSONL（不包含原始提示词、补丁、模型回答或仓库文件内容）。可这样读取报告并记录人工反馈：

```powershell
secondjudge-mcp completion shadow-report --audit C:\Users\you\.codex\secondjudge-audit.jsonl --out C:\private\shadow-report.json
secondjudge-mcp completion shadow-feedback --audit C:\Users\you\.codex\secondjudge-audit.jsonl --id <shadow-id> --verdict false_hold --note "Why"
```

报告会区分错误批准、错误保留、纠正建议、后续批准、缓存复用、重试、模型调用、格式异常或不可用的复核以及分歧。可将建议的五天或 30–50 个已评估任务窗口作为实际检查点，再选择 **采用（adopt）**、**改进（refine）** 或 **暂停（pause）**。参见 [docs/COMPLETION-RUNNER.md](docs/COMPLETION-RUNNER.md) 和 [docs/COMPLETION-SHADOW-EVALUATION.md](docs/COMPLETION-SHADOW-EVALUATION.md)。

### 🧬 Anthropic Messages 与 Claude Code 专项支持

- **Anthropic Messages 轨迹：** `secondjudge_trajectory` 除 LangSmith、OpenAI Chat Completions、OpenAI Responses 和 ATIF 外，也接受 Anthropic Messages transcript。它向 raven-1 发送 1–10 个带类型的 `noul`、`choice` 或 `score` 问题，并返回带证据片段的回答；格式异常、无效片段和拒答都会失败关闭。
- **Claude Code transcript 与 Stop-hook 逻辑：** `secondjudge-mcp trajectory-hook` 接受 Claude Code `Stop` 载荷（`transcript_path`，可选 `last_assistant_message` 和 `stop_hook_active`），并自动识别 Claude Code JSONL transcript、Codex rollout JSONL、通用 JSONL 或直接的 raven-1 JSON 文件。它默认返回 Stop-hook JSON。设置 `SECONDJUDGE_TRAJECTORY_GUARD=1` 后，除非 `stop_hook_active` 已设置，`retry` 会变成阻断决定。配置见 [examples/trajectory-hook.md](examples/trajectory-hook.md)。
- **Claude Code PreToolUse 门控：** 共享的 [hook-gate 示例](examples/hook-gate.mjs) 使用 Claude Code 和 Codex 的 `PreToolUse` 线协议，把匹配的工具调用交给 `secondjudge_decide` 判断；参见 [examples/hook-gate.md](examples/hook-gate.md)。
- **Claude Code 安装与 skill 接线：** MCP 注册和 skill 配置见 [Claude Code 安装指南](docs/install/claude-code.md)。

### 🔏 Enhanced Verification 与门控预检

**Enhanced Verification** 默认关闭。设置 `SECONDJUDGE_ENHANCED_VERIFICATION=true` 后，可使用独立的 `secondjudge-mcp evidence` CLI：它在仓库之外的受保护任务目录中本地运行受信任的检查，并签署可在接受任务前离线验证的回执。它不会向 MCP 服务器添加文件系统或执行工具，现有 MCP 调用仍使用你配置的提供方。复核默认只在本地进行；云端复核需要显式授权。设置、复核选项、清理、限制与信任边界见 [docs/EVIDENCE.md](docs/EVIDENCE.md)。

对于任何严格门控，`scripts/gate-preflight.mjs` 都会根据真实命令输出构建 `secondjudge_gate` 数据包，而不是手写摘要。运行 `node scripts/gate-preflight.mjs gate-spec.json --out gate-packet.json`；它会检查退出码和声明中的期望值，拒绝无效 UTF-8 和 U+FFFD，失败时不写入文件，并写出解析后能保留 emoji 的 ASCII 安全 JSON。参见 [docs/gate-preflight.md](docs/gate-preflight.md)。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🛡️ 示例：当 agent 说“完成”时

你的 agent 报告：*“完整测试套件全部通过，没有任何失败。”* 测试日志却写着：*2 个通过，1 个失败。*

Second Judge 返回 `escalate` 动作，并将失败的声明标记为 `contradicted`，因此你的 hook 或策略可以在交接给你之前将其拦住。

<p align="center"><img src="docs/assets/secondjudge-gate-example-1200x630.png" alt="Second Judge 门控示例：所有测试通过的声明与 2 个通过、1 个失败的证据相矛盾，动作为 escalate。" width="720" /></p>

<details>
<summary>查看原始门控结果（JSON）</summary>

```jsonc
// secondjudge_gate（结果节选）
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

更多模式见 [examples/](examples/)：用 hooks 对 harness 工具调用进行门控，或使用 Exa 搜索对信息流进行分类。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 📊 性能与实证

- 每次判断约 **150–500 ms**，成本不到一美分；测量条件见 [docs/BENCHMARKS.md](docs/BENCHMARKS.md)。
- **经过验证的模型配置**，并对格式异常或低置信度答案采用失败关闭处理。
- **Node.js 22+**，支持 stdio 或无状态 HTTP；`npm test` 无需 API 密钥即可运行。
- **MIT 许可**。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## ⚙️ 配置

设置 `SECONDJUDGE_PROVIDER` 和 `SECONDJUDGE_MCP_MODEL` 以选择路由和模型。包的默认模型是 `jev-1.16.0`（固定为 Jev 1.16 LTSafe；OpenRouter 会映射为 `typesafe/jev-1.16`）。`secondjudge_trajectory` 是可选且独立的：它通过 OpenRouter Decisions API 使用 `langchain/raven-1`，并且需要 `OPENROUTER_API_KEY`。完整提供方说明：[docs/CONFIGURATION.md](docs/CONFIGURATION.md)。

<details>
<summary><strong>查看环境变量和提供方选项</strong></summary>

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `TYPESAFE_API_KEY` | 无 | TypeSafe 直连；设置后为默认提供方。可在 [console.typesafe.ai/settings/keys](https://console.typesafe.ai/settings/keys) 获取。 |
| `OPENROUTER_API_KEY` | 无 | OpenRouter；在未设置 `TYPESAFE_API_KEY` 时使用。也启用多模态媒体输入、任意 OpenRouter Decisions 模型 slug，以及 `secondjudge_trajectory` 所需的 raven-1 路由。 |
| `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` | 无 | Cloudflare Workers AI。 |
| `AI_GATEWAY_API_KEY` | 无 | Vercel AI Gateway。 |
| `SECONDJUDGE_PROVIDER` | `auto` | 强制使用 `typesafe`、`openrouter`、`cloudflare`、`vercel`、`openai-decisions` 或 `compatible`。 |
| `SECONDJUDGE_MCP_MODEL` | `jev-1.16.0` | 12 个通用判断工具使用的模型，在启动时解析一次。接受 Jev 别名、带提供方前缀的 OpenRouter Decisions slug 或 Cloudflare Clef 别名。 |
| `SECONDJUDGE_TRAJECTORY_MODEL` | `langchain/raven-1` | 仅用于 `secondjudge_trajectory` 的轨迹模型，在启动时解析一次。发送到 OpenRouter `POST /api/v1/decisions`（可用 `SECONDJUDGE_TRAJECTORY_BASE_URL` 或 `SECONDJUDGE_OPENROUTER_BASE_URL` 覆盖 API 根地址）。 |
| `SECONDJUDGE_API_BASE_URL` + `SECONDJUDGE_API_KEY` | 无 | 自定义 `compatible`（完整 System One/Jev 端点）或 `openai-decisions` 端点，使用你自己的密钥和模型。 |

**可选功能开关：**

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `SECONDJUDGE_TRAJECTORY_HOOK` | 关闭 | 设为 `1`（或传入 `--enable`）以启用轮次结束后运行的轨迹 hook。 |
| `SECONDJUDGE_TRAJECTORY_GUARD` | 关闭 | 设为 `1`，让 trajectory-hook 的 guard 动作返回 Stop-hook 重试/阻断决定，而不再只是警告。 |
| `SECONDJUDGE_COMPLETION_SHADOW` | 关闭 | 设为 `1`，让 Codex 和 OpenCode hooks 在严格门控结果后分离启动顾问式完成影子评估。 |
| `SECONDJUDGE_ENHANCED_VERIFICATION` | 关闭 | 设为 `true` 以使用独立的私有证据与签名回执 CLI。 |
| `SECONDJUDGE_GATE_STRICT` | 关闭 | 设为 `1` 或 `true`，让 Codex 插件的 Stop 提醒在会话未判断时阻断（`stop_hook_active` 为真时除外）。 |
| `SECONDJUDGE_TASK_GUARD` / `SECONDJUDGE_TASK_GUARD_DRIFT` | 开启 / 开启 | 插件 Task Guard 控制：`0`、`false`、`off` 或 `no` 可完全关闭 Task Guard，或仅保留本地建议而禁用模型驱动的漂移检查。 |

**提供方路由：**

- **TypeSafe 直连**：设置 `TYPESAFE_API_KEY` 时为默认选项。
- **OpenRouter**：通过 `SECONDJUDGE_MCP_MODEL` 使用任意带提供方前缀的 Decisions 模型 slug，包括 `jev-1.16.0`（默认）、`jev-latest`、`google/gemini-decision-*`、`perplexity/pplx-decider-*`、`cloudflare/clef-*`、`liquid/d1.*` 以及免费层级 slug。
- **Cloudflare Workers AI**：`clef-flash` 或 `clef`。
- **Vercel AI Gateway**：`AI_GATEWAY_API_KEY`。
- **OpenAI 格式 Decisions 端点**：任何使用 OpenAI Decisions API 的端点（OpenAI 或兼容市场），设置 `SECONDJUDGE_PROVIDER=openai-decisions`、base URL、密钥和模型。
- **兼容 Jev/System One 的端点**：使用你自己的端点、密钥和模型，设置 `SECONDJUDGE_PROVIDER=compatible`。

**轨迹评估（可选）：** `secondjudge_trajectory` 通过 OpenRouter `POST /api/v1/decisions` 调用 LangChain 的 raven-1 Trajectory Model（beta；在 2027-01-01 00:00 UTC 之前免费）。设置 `OPENROUTER_API_KEY`，模型默认为 `langchain/raven-1`。发送一条轨迹（支持 LangSmith、OpenAI Chat Completions、OpenAI Responses、Anthropic Messages 或 ATIF；最多 5M tokens / 40 MB）和 1-10 个带类型的 `noul`、`choice` 或 `score` 问题，或者改用 `preset: "guard"` 获取内置的四项检查及带失败关闭的 `guard.action`（`continue` / `retry` / `review` / `stop`）、原因、归一化策略和信号；格式异常、拒答、低置信度或自相矛盾一律为 `review`。用 `guard_policy` 调整阈值和失败模式列表。离线报告：

```sh
secondjudge-mcp trajectory-eval --input runs.jsonl --output report.json --label prompt-v2
secondjudge-mcp trajectory-eval --input runs.jsonl --output report.json --baseline baseline.json
```

每个 JSONL 行（或 JSON 数组项）为 `{"id": "optional", "label": "optional", "trajectory": ...}`。请求结构与完整字段见 [docs/TOOLS.md#secondjudge_trajectory](docs/TOOLS.md#secondjudge_trajectory)。

**轮次结束后轨迹钩子（可选）：** 该钩子默认关闭。设置 `OPENROUTER_API_KEY` 和 `SECONDJUDGE_TRAJECTORY_HOOK=1`（或传入 `--enable`），再把 `npx -y secondjudge-mcp@latest trajectory-hook` 接入你的 harness；未设置时命令会静默退出并返回 0，不会调用模型。它不限于 Claude Code：Claude Code 和 Codex 的 `Stop` 钩子可直接使用（自动识别各自的 transcript），OpenCode V2 插件可监听 `session.idle`，通用适配器/包装器/CI 任务可发送内联 raven-1 轨迹或 transcript 文件。每轮请求结束时，它会用 guard 预设评估已完成的轨迹，向用户显示紧凑的迷你报告（动作、失败模式、分数、修复建议和证据），并将完整观察结果追加到 `~/.secondjudge/trajectory-evaluations.jsonl`（可用 `SECONDJUDGE_TRAJECTORY_LOG` 或 `--log` 覆盖，或用 `--no-log` 关闭）。完整轨迹会发送给 OpenRouter/raven-1，但不会写入日志。要确认它正在记录，可检查该文件，或聚合为报告（加 `--baseline prior.json` 可比较差异）：

```sh
secondjudge-mcp trajectory-report --input ~/.secondjudge/trajectory-evaluations.jsonl --output report.json
```

Claude Code、Codex、OpenCode 设置，通用适配器约定，以及 guard 行为、隐私与费用说明见 [examples/trajectory-hook.md](examples/trajectory-hook.md)。

密钥和模型 ID 保留其上游名称。结果会将 `model_status` 报告为 `verified`、`available` 或 `unverified`。阈值针对 Jev 默认值调校，因此切换模型时请重新调校。

</details>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## ❓ 常见问题

<details>
<summary><strong>为什么不直接让我的 agent 审查自己的工作？</strong></summary>

它会的，而且用的是同一个模型、同一份上下文和同样的盲区。Second Judge 增加了一个独立的决策模型，提供带类型、失败关闭的判断。

</details>

<details>
<summary><strong>这不就是“另一个 LLM 审查”吗？</strong></summary>

不是。它返回类型化结构：概率分布、判定、分数、动作标签和置信度。你的代码负责应用阈值和策略。

</details>

<details>
<summary><strong>我的数据会去哪里？</strong></summary>

默认情况下，你发送的文本和媒体会前往你配置的决策模型提供方，Second Judge 本身不存储任何内容。可选功能会各自保留本地记录：轨迹观察结果、脱敏后的影子评估审计记录、完成策略状态与重试账本，以及私有证据回执。证据 CLI 只有在显式授权后才进行云端复核，影子记录从不包含原始提示词、补丁、模型回答或仓库文件内容。详见 [docs/EVIDENCE.md](docs/EVIDENCE.md)、[docs/COMPLETION-SHADOW-EVALUATION.md](docs/COMPLETION-SHADOW-EVALUATION.md) 和 [examples/trajectory-hook.md](examples/trajectory-hook.md)。

</details>

<details>
<summary><strong>它能与哪些 harness 配合使用？</strong></summary>

任何 MCP 客户端。已有复制粘贴配置的 harness 见[按 Harness 安装](#-按-harness-安装)。

</details>

<details>
<summary><strong>我可以免费使用 / 使用自己的模型吗？</strong></summary>

可以。服务器采用 MIT 许可；你只需为使用量向提供方付费。可以自带密钥和模型，或选择 OpenRouter 提供的任意 Decisions 模型。

</details>

<details>
<summary><strong>它支持图像、PDF、音频和视频吗？</strong></summary>

支持，作为可选的 `media` 附件，通过 OpenRouter 或兼容端点使用，前提是模型支持相应模态。不支持的提供方会返回清晰的错误。在信任媒体之前先进行筛查，并对高后果事实对照原始来源进行核查。

</details>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🔒 安全与限制

- **工具只提供建议；你的代码负责执行。** 在阻断或放行动作之前，设置你自己的阈值。
- **将被判断的内容视为不可信数据。** `secondjudge_screen` 返回的 `pass` 只是一个信号，而不是保证。请在你的 harness 中遵守 `block` 和 `review`。
- **它从不运行测试或应用补丁。** `secondjudge_review` 和 `secondjudge_gate` 评估你提供的 diff 和证据。
- **当后果严重时，请单独核实重要事实。**

请按照 [SECURITY.md](SECURITY.md) 报告漏洞。Enhanced Verification、hook 门控和完成影子记录均为可选功能；其默认值与信任边界见 [13 个工具之外](#-13-个工具之外)。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 💬 社区与支持

Second Judge 采用 MIT 许可，免费且开源——没有付费层级。加入 [Telegram 社区][telegram-link] 分享 harness 配置、hooks 和实践案例，或通过 [Ko-fi][kofi-link] 留下可选打赏，支持维护、文档、基准测试和提供方测试。

- 💬 [Telegram 社区][telegram-link] — 提问、分享配置，展示 Second Judge 抓到了哪些问题。
- ☕ [Ko-fi 支持][kofi-link] — 可选打赏；服务器对所有人保持免费，不提供任何专属特权。

如需报告 bug 或请求功能，请使用 [GitHub Issues](https://github.com/xenstar/second-judge/issues) 和 [SUPPORT.md](SUPPORT.md)。

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🤝 贡献指南

欢迎贡献：bug 报告、harness 配置、文档修正，或展示 Second Judge 抓住错误“完成”声明的案例。查看 [Issues](https://github.com/xenstar/second-judge/issues) 和 [CONTRIBUTING.md](CONTRIBUTING.md)。

```bash
npm install
npm run build
npm test            # 单元测试，无需 API 密钥
npm run test:e2e    # 实时 API 测试；需要 TYPESAFE_API_KEY
```

<p align="center">
  <a href="https://github.com/xenstar/second-judge/pulls"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square" alt="欢迎 PR" /></a>&nbsp;
  <a href="https://github.com/xenstar/second-judge/graphs/contributors"><img src="https://img.shields.io/github/contributors/xenstar/second-judge?style=flat-square&amp;color=black" alt="贡献者" /></a>
</p>

<div align="right"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></div>

## 🔗 链接、致谢与许可

**上游致谢：** Second Judge 基于 Joey Kudish 的 [Jev MCP](https://github.com/jkudish/jev-mcp)（MIT 许可）派生。其问题设计延续了上游工作以及文档中引用的 TypeSafe cookbooks。

**文档：** [安装指南](docs/install/README.md) · [工具](docs/TOOLS.md) · [配置](docs/CONFIGURATION.md) · [基准测试](docs/BENCHMARKS.md) · [示例](examples/) · [安全](SECURITY.md) · [更新日志](CHANGELOG.md) · [贡献指南](CONTRIBUTING.md)

**许可：** [MIT](LICENSE) © 2026 Second Judge 贡献者

---

<p align="center"><a href="#second-judge"><img src="https://img.shields.io/badge/-BACK_TO_TOP-black?style=flat-square" alt="返回顶部" /></a></p>

<!-- 引用式社区链接 -->
[telegram-shield]: https://img.shields.io/badge/Telegram-community-26A5E4?logo=telegram&logoColor=white&style=flat-square
[telegram-link]: https://t.me/secondjudge
[kofi-shield]: https://img.shields.io/badge/Ko--fi-support-ff5f5f?logo=kofi&style=flat-square
[kofi-link]: https://ko-fi.com/hishadman
