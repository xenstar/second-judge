---
id: JM-113
title: Recheck repository state after model review before returning approval
status: Done
assignee:
  - '@assistant'
created_date: '2026-12-26T09:48:02Z'
updated_date: '2026-12-26T16:13:19Z'
field_updated_at:
  status: '2026-12-26T16:13:19.878Z'
  assignee: '2026-12-26T09:56:57.606Z'
  content: '2026-12-26T16:13:19.878Z'
labels: []
milestone: m-10 - v0.21.0---trusted-completion-runner
dependencies: []
priority: high
ordinal: 128000
workflow_history:
  - at: '2026-12-26T09:48:06Z'
    status: To Do
  - at: '2026-12-26T09:56:57Z'
    from: To Do
    status: In Progress
  - at: '2026-12-26T10:19:56Z'
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-26T16:13:19Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reproduced on 964bb5e in the disposable completion-runner fixture. Enable focused review, edit src/feature.js, then have the injected reviewer write FAIL into docs/guide.md before returning the valid high-confidence pass fixture. The runner returned approve and wrote a ledger entry while an immediate run of check.mjs exited 1. In src/completion-runner.ts the last snapshot precedes await reviewer.ask. The old revision is identified but the checkout changed before approval was returned.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Recheck HEAD, diff digest and changed paths after asynchronous judgment and before accepting or persisting its result. Drift or snapshot failure cannot approve.
- [x] #2 On drift tell the agent to rerun against the final revision. Discard the stale result without spending a retry or caching approval.
- [x] #3 Add offline regression coverage for focused and semantic review with a mid-review change, plus an unchanged control that still approves and reuses the cache. Leave strict receipts and plugin behavior unchanged.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproduced a stale approval in the injected focused-review fixture. The runner now snapshots again after the model answers and before accepting/caching. Drift or unreadable state returns a blocking repository_changed_during_model_review or repository_unverifiable_after_model_review finding, discards modelReview, leaves ledger untouched, and spends no retry. Added focused and semantic regression tests, including an unchanged approve+cache control and retained prior unresolved attempt. Completion runner/criteria/ledger tests 22/22 pass; build/typecheck pass.

Operator override: user explicitly authorized completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Post-model-review repository state recheck fix and regression tests shipped in v0.21.0; all 3 acceptance criteria passed. Closed with owner-authorized operator override; final strict gate did not auto-accept.
<!-- SECTION:FINAL_SUMMARY:END -->
