# Contributing to Second Judge

Thanks for considering a contribution. Second Judge is a small MCP server with a narrow scope: twelve general typed judgment tools over a configurable decision model, plus one optional trajectory tool (`secondjudge_trajectory`), with question design kept in the server so every caller gets well-formed judgments.

## Ways to help (no code required)

- **Try it and report friction** - open an issue with your harness, config, and what you expected.
- **Share a harness config** - Claude Code, Codex, OpenCode, Grok Build (formerly Cursor), Amp, Cline, Windsurf, Gemini CLI, or any MCP client.
- **Improve docs** - a confusing install step or unclear tool description is a real bug.
- **Add a recipe** - a hook, workflow, or example showing Second Judge catching a bad "done" claim.
- **Give it a star** if it is useful - it helps other developers find it.
- **Join the community** - ask questions and share configs in the [Second Judge Telegram group](https://t.me/secondjudge).
- **Support the project** - Second Judge stays free MIT with no paid tier; an optional tip on [Ko-fi](https://ko-fi.com/hishadman) helps maintenance, docs, and testing.

## Development

```bash
npm install
npm run build
npm run typecheck
```

Node.js 22 or newer. TypeScript, ESM.

## Tests

```bash
npm test            # unit tests, offline
npm run test:e2e    # live API tests, requires TYPESAFE_API_KEY
```

CI runs `npm run typecheck`, `npm run build`, and `npm test` (the offline suite), and the required `test` check must pass before a pull request can merge. `npm run test:e2e` runs only when `TYPESAFE_API_KEY` is configured. If you add behavior, add the test that would have caught its absence.

## Pull requests

- Keep changes small and scoped to one tool or one helper.
- New judgments belong in the tool questions and criteria, not in post-processing that second-guesses the model.
- Do not add tools without opening an issue first describing the judgment you want and why the existing thirteen do not cover it.
- Update the README and docs/TOOLS.md for any tool whose arguments or results change.
- Preserve fail-closed behavior: malformed or low-confidence answers must route to review/escalate, not pass.
- By contributing, you agree your contribution is licensed under the MIT License.
- Please be kind and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Maintainer releases

Only maintainers publish. Do not bump the package version or run `npm publish` from a normal contributor pull request.

When the owner has authorized shipping a change, maintainers follow the [release SOP](docs/RELEASE.md): merge completed PRs through protected `main` after the required `test` check, prepare and verify a `release/vX.Y.Z` PR, merge it, tag the merge commit, publish the GitHub release, publish to npm, and verify registry propagation and `gitHead`. Merging on GitHub does not update npm; the npm publish is a separate, explicit step. Never reuse or move a release tag.

## Notes

- The tools intentionally follow TypeSafe cookbook patterns. Link the relevant cookbook when you change a question design.
- Thresholds are parameters, not constants. Keep defaults in one place and document changes.
- Second Judge is derived from an MIT-licensed upstream project; keep upstream attribution intact in LICENSE and README.
