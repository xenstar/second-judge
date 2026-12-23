# Releasing Second Judge

This is the maintainer SOP for merging finished work and shipping a Second Judge release. It records the workflow verified for `v0.20.1` (2026-12-23). Agent instructions live in [AGENTS.md](../AGENTS.md); public contribution rules live in [CONTRIBUTING.md](../CONTRIBUTING.md).

## Principles

- **Merge and publish only when authorized.** The owner must ask to ship or release the work, or the task must explicitly include release. Once authorized, carry the release through end to end instead of leaving a PR open for the owner to merge by hand.
- **GitHub merge and npm publish are separate.** Merging to `main` updates the repository. Users on `npm install -g secondjudge-mcp@latest` or `npx -y secondjudge-mcp@latest` receive nothing until the new version is published to npm.
- **Never bypass `main` protection.** Ruleset `Protect main` (id `29799384`) on `xenstar/second-judge` blocks direct pushes, deletion, and force-pushes. Changes reach `main` only through a pull request with a passing `test` check. There are no bypass actors.
- **Verify the shipped artifact, not just the commit.** A release is complete only when the GitHub tag/release, npm `latest` dist-tag, and `gitHead` all agree with the verified merge commit.
- **Tags are immutable.** Never reuse, move, or delete an existing tag, including `v0.15.0` and `v0.16.0`. GitHub and npm releases are immutable too; ship a new patch instead of overwriting a bad release.

## Repository and tooling facts

| Item | Value |
| --- | --- |
| GitHub repo | `xenstar/second-judge` |
| Protected branch | `main` (PR + required `test` check) |
| CI workflow | `.github/workflows/ci.yml` — runs typecheck, build, offline tests; optional live e2e when the secret exists |
| CI triggers | PRs, pushes to `main` and `release/**`, and manual `workflow_dispatch` |
| Package | `secondjudge-mcp` on npm, default tag `latest` |
| Release branch | `release/vX.Y.Z` |
| Release commit | Merge commit of the release PR on `main` |
| Tag / GitHub release | `vX.Y.Z` (lightweight tag on the release merge commit) |
| Version files | `package.json`, `package-lock.json`, `plugins/secondjudge/plugin.json`, `plugins/secondjudge/.codex-plugin/plugin.json`, `CHANGELOG.md` |

Use `gh` for GitHub operations, `git` for repository state, and `npm` for the registry. Confirm `npm whoami` and `gh auth status` before starting. Never print or commit registry tokens.

## 1. Confirm authorization and current state

```powershell
cd 'E:\AI Projects\OpenCode\JevMCP\worktree\main'
git fetch origin --prune
git status --short --branch
git pull --ff-only origin main
npm whoami
npm view secondjudge-mcp version dist-tags.latest gitHead
gh pr list --repo xenstar/second-judge --state open --json number,title,headRefName,baseRefName,mergeStateStatus
git tag --sort=-v:refname | Select-Object -First 5
```

Choose the next semantic version: patch for compatible fixes, minor for backward-compatible features, and major for breaking changes. Before preparing the release, confirm the target version is unused:

```powershell
npm view secondjudge-mcp@X.Y.Z version
```

A 404-style "not found" response is expected for a new version; if the version already exists, stop and choose a new one.

## 2. Merge the completed change PRs

Merge feature/fix PRs first; do not combine unrelated code and release metadata before CI has tested them separately.

```powershell
gh pr checks <N> --repo xenstar/second-judge --watch --interval 10
gh pr view <N> --repo xenstar/second-judge --json state,mergeable,mergeStateStatus,statusCheckRollup,url
gh pr merge <N> --repo xenstar/second-judge --merge
```

- Wait for `test` to be `pass` and `mergeStateStatus` to be `CLEAN`.
- If no check is reported, trigger the manual fallback: `gh workflow run ci.yml --repo xenstar/second-judge --ref <branch>`, then wait for `test` to finish.
- If the PR head is stale or conflicts, update it from `main` and wait for the new check; do not force-push `main`.
- After each merge, update the local checkout:

```powershell
git checkout main
git pull --ff-only origin main
```

## 3. Prepare the release branch

Create the release branch from the updated `main`, then bump every version file consistently:

```powershell
git checkout -b release/vX.Y.Z
npm version X.Y.Z --no-git-tag-version
```

`npm version --no-git-tag-version` updates `package.json` and both version fields in `package-lock.json`. Manually update:

- `plugins/secondjudge/plugin.json` → `"version": "X.Y.Z"`
- `plugins/secondjudge/.codex-plugin/plugin.json` → `"version": "X.Y.Z"`
- `CHANGELOG.md` → turn `## Unreleased` into `## X.Y.Z` (or add the new section) with the user-visible fixes/features from the release

Check for missed version references and review the diff:

```powershell
rg -n --hidden -g '!node_modules' -g '!.git' -g '!dist' '"version": "0\.20\.0"' .  # replace 0.20.0 with the previous release version
git diff --stat
git diff --check
```

Only update historical `CHANGELOG.md` entries and Backlog task files when they are wrong; never rewrite old release notes to match a new version.

## 4. Verify the release tree

Run all required checks on the release branch and inspect the package contents before committing:

```powershell
npm run build
npm run typecheck
npm test
npm pack --dry-run
```

Require build, typecheck, and all offline tests to pass. Record the exact test count. Confirm the tarball reports the new version and does not include `backlog/`, `research/`, credentials, logs, or other private material.

## 5. Open, verify, and merge the release PR

```powershell
git add -- CHANGELOG.md package.json package-lock.json plugins/secondjudge/plugin.json plugins/secondjudge/.codex-plugin/plugin.json
git commit -m "Release X.Y.Z"
git push -u origin release/vX.Y.Z
gh pr create --repo xenstar/second-judge --base main --head release/vX.Y.Z --title "Release X.Y.Z" --body "<summary of fixes/features and local test results>"
```

Wait for CI, then merge on GitHub:

```powershell
gh pr checks <N> --repo xenstar/second-judge --watch --interval 10
gh pr view <N> --repo xenstar/second-judge --json state,mergeable,mergeStateStatus,statusCheckRollup,url
gh pr merge <N> --repo xenstar/second-judge --merge
git checkout main
git pull --ff-only origin main
git diff --exit-code <release-commit-sha> HEAD
```

Pushing `release/**` and opening the PR can create two `test` runs; both must pass. The final `git diff --exit-code` proves the merged tree is identical to the tested release branch tree.

## 6. Tag and publish the GitHub release

Tag the release merge commit (not the branch commit unless the merge was fast-forward, which it is not under the PR rules), push the tag, and create the GitHub release:

```powershell
git tag vX.Y.Z <release-merge-commit-sha>
git push origin vX.Y.Z
gh release create vX.Y.Z --repo xenstar/second-judge --title "Second Judge X.Y.Z" --notes-file <path-to-notes.md>
gh release view vX.Y.Z --repo xenstar/second-judge --json name,tagName,publishedAt,isDraft,isPrerelease,targetCommitish,url,body
```

Write the release notes to a temporary Markdown file and pass `--notes-file`. Avoid inline PowerShell double-quoted notes: PowerShell treats backticks as escape characters, which can silently corrupt backticked commands in the release body. Verify the body after publishing; `gh release edit vX.Y.Z --notes-file ...` can fix formatting without moving the tag.

The release must be non-draft, non-prerelease, and point at `vX.Y.Z` and `main`.

## 7. Publish to npm

Publish from the clean, updated `main` checked out at the release merge commit:

```powershell
git status --short --branch
npm whoami
npm publish --access public
```

`npm publish` runs `prepare` → `npm run build`; expect the tarball summary for `secondjudge-mcp@X.Y.Z` and a `+ secondjudge-mcp@X.Y.Z` confirmation.

The registry can take several minutes to show the new `latest`. Poll `npm view` rather than assuming immediate visibility, and do not republish:

```powershell
$ok = $false
for ($i = 1; $i -le 10; $i++) {
  $v = npm view secondjudge-mcp version dist-tags.latest gitHead 2>$null
  "attempt $i: $($v -join ' | ')"
  if ($v -match "X\.Y\.Z" -and $v -match "<release-merge-commit-sha>") { $ok = $true; break }
  Start-Sleep -Seconds 15
}
"npm_ready=$ok"
```

A release is complete only when `version = 'X.Y.Z'`, `dist-tags.latest = 'X.Y.Z'`, and `gitHead` equals the full release merge commit SHA. If the registry still shows the old version after a few minutes, check the publish log and npm status; never run `npm publish` again for the same version because npm rejects duplicate versions.

## 8. Verify the live release

Check all three publication surfaces and CI:

```powershell
npm view secondjudge-mcp version dist-tags.latest gitHead
gh release view vX.Y.Z --repo xenstar/second-judge --json name,tagName,publishedAt,isDraft,isPrerelease,url
git show -s --format='%H %s' vX.Y.Z
git describe --tags --exact-match HEAD
gh run list --repo xenstar/second-judge --branch main --limit 5 --json databaseId,headSha,status,conclusion,displayTitle,workflowName,url
```

Report the release links, version, commit SHA, test results, CI result, and any advisory-review caveat to the owner. Do not claim a release is live until the npm check shows the new version as `latest`.

## 9. Close Backlog tasks and remove worktrees

Record the shipped state on each released task: mark acceptance criteria checked, add a final summary, append release links/verification, and set status `Done`. Because `main` is protected, put this bookkeeping on a `chore/close-<ID>` branch, open a PR, wait for `test`, and merge it the same way as any other PR.

```powershell
backlog task edit <ID> -s Done --final-summary "<shipped summary>" --append-notes "<release links, tag, npm version, test and CI evidence, any owner waiver>"
```

Do not bump the package version or publish to npm for a bookkeeping/docs-only PR. After the closure PR is merged, pull `main` and remove the task checkout while keeping its Git branch unless the owner asks for deletion:

```powershell
git pull --ff-only origin main
git worktree remove ../task-<ID>
git worktree list
git status --short --branch
```

## Release checklist

- [ ] Owner authorized shipping/releasing; `gh` and `npm` are authenticated
- [ ] All code/fix PRs are merged on GitHub with `test` green
- [ ] `release/vX.Y.Z` branch bumps `package.json`, `package-lock.json`, both plugin manifests, and `CHANGELOG.md`
- [ ] `npm run build`, `npm run typecheck`, `npm test`, `npm pack --dry-run`, and `git diff --check` pass
- [ ] Release PR is merged on GitHub with `test` green, and merged tree matches tested tree
- [ ] Lightweight tag `vX.Y.Z` points at the release merge commit and is pushed
- [ ] GitHub release `vX.Y.Z` is non-draft, non-prerelease, with verified notes
- [ ] `npm publish --access public` succeeded and registry propagation is confirmed
- [ ] `npm view secondjudge-mcp version dist-tags.latest gitHead` shows `X.Y.Z` / `X.Y.Z` / full release merge SHA
- [ ] Task bookkeeping PR merged and task worktree removed
