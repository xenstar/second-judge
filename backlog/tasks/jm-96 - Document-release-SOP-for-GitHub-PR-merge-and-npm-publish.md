---
id: JM-96
title: Document release SOP for GitHub PR merge and npm publish
status: In Progress
assignee:
  - '@opencode'
created_date: '2026-12-23T13:54:14Z'
updated_date: '2026-12-23T13:54:14Z'
field_updated_at:
  content: '2026-12-23T13:54:14.512Z'
  status: '2026-12-23T13:54:14.512Z'
labels: []
dependencies: []
modified_files:
  - docs/RELEASE.md
  - AGENTS.md
  - CONTRIBUTING.md
priority: medium
type: docs
ordinal: 112000
workflow_history:
  - at: '2026-12-23T13:54:14.512Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Record the verified maintainer release workflow in project docs so later runs can merge through protected main, publish to npm, verify the release, and close tasks without re-deriving the process. The docs must make clear that GitHub merge alone does not update npm, that npm release happens only when the owner authorizes shipping, and that a completed authorized release is carried through end to end.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs/RELEASE.md documents the end-to-end maintainer release SOP, including authorization, PR/CI merge, version files, checks, release PR/CI/merge, tag/GitHub release, npm publish, registry propagation/gitHead verification, and task closure/worktree cleanup.
- [ ] #2 AGENTS.md points to docs/RELEASE.md and accurately states protected main requirements, PR/CI merge, npm publish, tag rules, and when a release may be performed.
- [ ] #3 CONTRIBUTING.md has a maintainer release section linking to docs/RELEASE.md and accurately describes required CI tests and optional live e2e tests.
- [ ] #4 Changes pass CI test and are merged via PR; no npm version bump or publish is made because no packaged runtime content changed.
<!-- AC:END -->

## Implementation Plan
<!-- SECTION:PLAN:BEGIN -->
Write a dedicated maintainer release SOP, link it from agent and contributor guidance, and update stale or incomplete release/CI statements.
<!-- SECTION:PLAN:END -->

## Implementation Notes
<!-- SECTION:NOTES:BEGIN -->
<!-- SECTION:NOTES:END -->
