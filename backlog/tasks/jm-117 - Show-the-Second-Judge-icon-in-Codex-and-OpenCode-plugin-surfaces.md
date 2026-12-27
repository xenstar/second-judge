---
id: JM-117
title: Show the Second Judge icon in Codex and OpenCode plugin surfaces
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T16:52:42Z'
updated_date: '2026-12-27T05:34:55Z'
field_updated_at:
  content: '2026-12-27T05:34:55.028Z'
  status: '2026-12-27T05:34:55.028Z'
labels:
  - plugins
  - ui
milestone: m-11
dependencies: []
references:
  - https://github.com/xenstar/second-judge/pull/47
  - https://github.com/xenstar/second-judge/releases/tag/v0.22.0
  - https://www.npmjs.com/package/secondjudge-mcp/v/0.22.0
modified_files:
  - docs/install/codex.md
  - examples/opencode-gate/README.md
  - examples/opencode-gate/gui/icons/logo.svg
  - examples/opencode-gate/gui/init.js
  - examples/opencode-gate/gui/plugin.toml
  - plugins/secondjudge/.codex-plugin/plugin.json
  - plugins/secondjudge/README.md
  - plugins/secondjudge/assets/logo.png
  - plugins/secondjudge/assets/logo.svg
  - plugins/secondjudge/plugin.json
  - src/server.ts
  - test/ask-sj.test.mjs
  - test/codex-gate.test.mjs
  - test/opencode-gate.test.mjs
priority: medium
type: feature
ordinal: 131000
workflow_history:
  - at: '2026-12-26T16:52:48Z'
    status: In Progress
  - at: '2026-12-27T05:34:55Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The approved Second Judge brand mark exists under docs/assets/brand but is not packaged into the Codex plugin or advertised by the MCP server. The OpenCode hook-only plugin has no icon surface, so add an optional Desktop GUI companion that renders the mark as a composer pill.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both Codex plugin manifests declare packaged logo and composerIcon assets that exist under the plugin root, and the same approved mark is used.
- [x] #2 The MCP server identity and all 13 registered tools advertise the packaged Second Judge icon, with an offline test covering initialize metadata and tools/list.
- [x] #3 The OpenCode example includes a valid optional Desktop GUI companion with plugin.toml, currentColor SVG, and a composer pill, plus install documentation.
- [x] #4 Focused tests, npm run build, npm run typecheck, and npm test pass in the task worktree.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented and verified locally: Codex manifests and packaged assets, MCP server/tool icon metadata, and an optional OpenCode Desktop composer pill. `npm run build`, `npm run typecheck`, 21 focused tests, the final 595-test suite, and the package dry-run all passed.

Second Judge advisory gate verified all 4 completion claims with no contradiction, but did not auto-accept the patch because its confidence in the blast-radius estimate stayed below the review band. No factual claim failed. The task remains In Progress pending review or explicit owner authorization.

🧑‍⚖️ Second Judge: ⚠️ Needs review — not ready to finish.
✅ Confirmed: packaged Codex assets and synchronized manifests.
✅ Confirmed: MCP initialize identity and all 13 tools expose the embedded SVG, with tests.
✅ Confirmed: the optional OpenCode Desktop companion matches the documented contract and has SVG and host tests.
✅ Confirmed: build, typecheck, 21 focused tests, 595-test full suite, package dry-run, and asset hashes.
❌ Unproven: the advisory gate did not reach its automatic approval threshold for blast-radius confidence; no factual claim was contradicted.
👉 Action: review the staged patch and either accept the risk or have the owner explicitly authorize completion.

Second Judge gate result on final shipped evidence: escalated because test-gap confidence stayed low; no factual contradiction was reported, while three claims were marked unsupported from the condensed diff summary. Operator override: user explicitly authorized completion after visually approving the local installation and instructing that the PRs be merged and released.

Shipped in secondjudge-mcp@0.22.0: release PR #47 merged at 6b0200c0593b737dfc9017e2c6ca5311b02565d5; tag and GitHub release v0.22.0 published; npm latest and gitHead verified against that commit; release PR CI and post-merge main CI passed. The owner visually approved the local installation before release.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shipped Second Judge identity icons in 0.22.0 across the Codex plugin, MCP server and all 13 tools, and the optional OpenCode Desktop composer pill; refreshed docs and tests are merged.
<!-- SECTION:FINAL_SUMMARY:END -->
