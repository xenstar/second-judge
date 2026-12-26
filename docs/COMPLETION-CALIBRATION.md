# Completion-gate calibration set

The public fixture is a deterministic **synthetic** set: 128 distinct task IDs, 64 calibration and 64 held-out, split by task family. It contains no private logs, user credentials, production content or judge scores. Labels cover complete, incomplete and indeterminate outcomes plus risk. A separate `complete-held` variant covers a correct task with an advisory finding and low reviewer confidence, so false holds can be measured separately from false approvals.

Regenerate deliberately with `node scripts/completion-calibration.mjs`. `--verify` checks the committed fixture still matches. Exclusions and split assignment live in the generator and are frozen by the fixture.

The labels were authored for this synthetic set by the developer, not produced by a Second Judge model. They are **not** independently human-reviewed field data. No private historical collection was performed for this public fixture. Real historical calibration requires a separately authorized, sanitized copy in private storage, with labels recorded before scores are revealed and disagreements resolved by an independent reviewer. Until that exists, public synthetic results must not be presented as field accuracy.
