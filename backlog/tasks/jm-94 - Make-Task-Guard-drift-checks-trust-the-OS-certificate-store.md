---
id: JM-94
title: Make Task Guard drift checks trust the OS certificate store
status: Done
assignee:
  - '@codex'
created_date: '2026-12-22T05:12:09Z'
updated_date: '2026-12-22T05:21:49Z'
field_updated_at:
  status: '2026-12-22T05:21:49.331Z'
  content: '2026-12-22T05:21:49.331Z'
labels: []
milestone: m-0
dependencies: []
modified_files:
  - plugins/secondjudge/scripts/task-guard-decision.js
  - examples/opencode-gate/task-guard-decision.js
  - test/task-guard.test.mjs
  - CHANGELOG.md
priority: high
type: bug
ordinal: 110000
workflow_history:
  - at: '2026-12-22T05:12:12Z'
    status: In Progress
  - at: '2026-12-22T05:21:49Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Codex Task Guard drift checks fail with fetch failed on Windows machines where a local TLS-inspecting proxy re-signs HTTPS traffic (for example Kaspersky root CA), because the hook's Node fetch trusts only bundled CAs. The HTTP supervisor already forces --use-system-ca, but hook processes can lack NODE_OPTIONS/NODE_EXTRA_CA_CERTS. Merge the OS certificate store into Node's default CA list inside the drift transport so hooks work without env inheritance or a restart.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 defaultFetchTransport merges tls.getCACertificates('system') into default CA certificates via tls.setDefaultCACertificates before the real fetch, feature-detected so Node 22 stays a no-op.
- [x] #2 plugins/secondjudge/scripts/task-guard-decision.js and examples/opencode-gate/task-guard-decision.js remain byte-identical.
- [x] #3 Unit tests cover the CA merge (merge called once, no-op when the API is missing or throws) and hooks.json is unchanged.
- [x] #4 Focused Task Guard tests, npm run build, and npm run typecheck pass; the fix is verified live against the OpenRouter decisions endpoint.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added mergeSystemCaCertificates() to task-guard-decision.js (and the byte-identical examples/opencode-gate copy). defaultFetchTransport merges tls.getCACertificates('system') into the default CA list via tls.setDefaultCACertificates once per process when the runtime exposes the Node 24.7+ APIs, and leaves custom fetchImpl callers untouched; hooks.json unchanged. Live check with NODE_OPTIONS/NODE_EXTRA_CA_CERTS cleared: runDriftCheck returned judged/on_track, confidence 0.92, one request, 2467 ms. Checks: node --test test/task-guard.test.mjs test/codex-task-guard.test.mjs test/codex-gate.test.mjs 31/31 pass; npm run build and npm run typecheck pass; npm test 524/528 (4 known ClassEval dataset-hash failures, same as JM-93).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Task Guard drift checks now trust the OS certificate store at runtime, so a local TLS-inspecting proxy no longer turns drift judgments into fetch failed when hook processes miss NODE_OPTIONS/NODE_EXTRA_CA_CERTS. Modified files: plugins/secondjudge/scripts/task-guard-decision.js, examples/opencode-gate/task-guard-decision.js, test/task-guard.test.mjs, CHANGELOG.md.
<!-- SECTION:FINAL_SUMMARY:END -->
