---
id: JM-117
title: Show the Second Judge icon in Codex and OpenCode plugin surfaces
status: In Progress
assignee:
  - '@assistant'
created_date: '2026-12-26T16:52:42Z'
labels:
  - plugins
  - ui
milestone: m-11
dependencies: []
priority: medium
type: feature
ordinal: 131000
workflow_history:
  - at: '2026-12-26T16:52:48Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The approved Second Judge brand mark exists under docs/assets/brand but is not packaged into the Codex plugin or advertised by the MCP server. The OpenCode hook-only plugin has no icon surface, so add an optional Desktop GUI companion that renders the mark as a composer pill.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Both Codex plugin manifests declare packaged logo and composerIcon assets that exist under the plugin root, and the same approved mark is used.
- [ ] #2 The MCP server identity and all 13 registered tools advertise the packaged Second Judge icon, with an offline test covering initialize metadata and tools/list.
- [ ] #3 The OpenCode example includes a valid optional Desktop GUI companion with plugin.toml, currentColor SVG, and a composer pill, plus install documentation.
- [ ] #4 Focused tests, npm run build, npm run typecheck, and npm test pass in the task worktree.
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
<!-- SECTION:NOTES:END -->
