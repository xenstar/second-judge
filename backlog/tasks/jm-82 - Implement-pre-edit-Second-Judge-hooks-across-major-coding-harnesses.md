---
id: JM-82
title: Implement pre-edit Second Judge hooks across major coding harnesses
status: To Do
assignee: []
created_date: '2026-12-17T15:51:17Z'
updated_date: '2026-12-17T15:52:42Z'
labels: []
dependencies: []
references:
  - docs/install/README.md
  - examples/opencode-gate/secondjudge-gate.js
  - skills/secondjudge/SKILL.md
priority: high
type: feature
ordinal: 81000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Agents often call Second Judge too late: final verification gets used heavily, while pre-edit decision calls are rare. The preferred solution is a harness-native hook or plugin wherever the harness exposes a suitable extension point, because the hook can inject the consequential-decision checkpoint at the correct moment and keep the behavior current without manually refreshing global instruction copies. It should suppress repeat reminders once secondjudge_decide has been consulted and exempt deterministic or routine choices. OpenCode currently has a plugin reminder, but its installed version is completion-oriented and gated on a dirty flag after changes; pending Git branch task-JM-81 (commit 6f0d504, not Backlog task JM-81) only improves wording, not timing. Codex currently has the MCP server, global instructions, and skill, but no Second Judge-specific pre-edit hook in hooks.json. Claude Code, DSH, Cursor, and other major harnesses need evidence-backed capability checks and hook adapters only where their supported extension points allow it. Harnesses without a usable hook may use the portable marked rule and skill as an advisory fallback; manual per-harness prompt copying is not the primary integration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A documented capability matrix covers OpenCode, Codex, Claude Code, DSH, Cursor, and each other major supported harness, citing the supported hook point and any limitation.
- [ ] #2 A shared harness-neutral hook contract specifies trigger and suppression rules, deterministic/routine exemptions, safe data handling, and observable status reporting, with deterministic tests.
- [ ] #3 For every harness with a suitable extension point, its hook is the primary integration and injects the current decision checkpoint at runtime without requiring manual global-rule edits.
- [ ] #4 The OpenCode plugin prompts before the first consequential edit rather than only after a dirty change, suppresses repeated prompts after secondjudge_decide, and records reminder/decision/verification lifecycle events reliably.
- [ ] #5 Codex hook behavior is verified end to end: a working pre-edit checkpoint exists through a supported hook, or the gap is documented and Codex is not claimed complete.
- [ ] #6 Claude Code and DSH each have a working hook adapter when their supported extension points allow one, with automated tests and install/update documentation.
- [ ] #7 Every additional major harness adapter is delivered as its own traceable child task with an end-to-end demonstration, rollback/uninstall behavior, and no effect when the harness is not installed.
- [ ] #8 Only harnesses without a usable hook use the advisory fallback; that fallback updates owned marker blocks or secondjudge folders, supports a read-only preview, preserves unrelated content, and reports conflicts.
- [ ] #9 npm run build, npm run typecheck, npm test, and all new hook tests pass without regressing the existing final-answer gate or MCP behavior.
- [ ] #10 Hook install guidance explains every manual trust or approval step in plain language, including what the hook reads or executes, its scope, how to approve it in the harness, and how to verify it is active; setup must never auto-approve, bypass trust controls, or describe an installed-but-unapproved hook as active.
- [ ] #11 Each harness reports hook state distinctly as installed-pending-approval, active-and-verified, denied, or unavailable; guidance keeps the advisory instruction fallback in place after denial or failed verification and confirms activation with a live test before claiming the hook works.
- [ ] #12 For a harness whose hook is approved and verified active, the always-on instruction block can be reduced to a concise fallback and pointer, while the versioned hook injects the actionable checkpoint and the skill keeps detailed routing; harnesses without an active hook retain the complete advisory guidance.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: user
created: 2026-12-17T15:52:42Z

---

Design clarification from the user: hook-first integration should let us shorten the long AGENTS/CLAUDE instruction block for harnesses with a verified active hook. However, some harnesses such as Codex require users to review and trust hooks manually. Installation docs and output must explain that approval clearly, and an installed hook awaiting approval must not count as active or justify removing the fallback guidance.

---
<!-- COMMENTS:END -->
