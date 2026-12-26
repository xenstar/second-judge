import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkCompletion, completionStateDir, initCompletionPolicy } from "../dist/completion-runner.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = join(root, "dist", "index.js");

function git(repo, ...args) {
  const result = spawnSync("git", args, { cwd: repo, encoding: "utf8", windowsHide: true });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout.trim();
}

function withRepo(fn) {
  const dir = mkdtempSync(join(tmpdir(), "sj-completion-runner-"));
  const repo = join(dir, "repo");
  const home = join(dir, "home");
  mkdirSync(join(repo, "docs"), { recursive: true });
  mkdirSync(join(repo, "src", "auth"), { recursive: true });
  mkdirSync(home, { recursive: true });
  git(repo, "init", "-q");
  git(repo, "config", "user.email", "test@example.com");
  git(repo, "config", "user.name", "Test");
  writeFileSync(join(repo, "docs", "guide.md"), "Initial guide\n");
  writeFileSync(join(repo, "src", "feature.js"), "export const value = 1;\n");
  writeFileSync(join(repo, "src", "auth", "session.js"), "export const session = true;\n");
  writeFileSync(join(repo, "check.mjs"), [
    "import { readFileSync, appendFileSync } from 'node:fs';",
    "const mode = process.argv[2] ?? 'docs';",
    "if (mode === 'unstable') { appendFileSync('docs/guide.md', 'changed during check\\n'); process.exit(0); }",
    "const text = readFileSync('docs/guide.md', 'utf8');",
    "console.log('node test run: 1 passed');",
    "process.exit(mode === 'fail' || text.includes('FAIL') ? 1 : 0);",
  ].join("\n") + "\n");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "initial");
  const base = git(repo, "rev-parse", "HEAD");
  const env = { ...process.env, SECONDJUDGE_COMPLETION_HOME: home };
  const policyPath = join(dir, "policy.json");
  const policy = {
    repo,
    base,
    task: "JM-900",
    target: "working-tree",
    request: "Update the guide and verify the test command passes.",
    requirements: [{ id: "r1", text: "The guide is updated and the configured check passes." }],
    checks: [{ id: "tests", name: "configured check", command: [process.execPath, join(repo, "check.mjs")], required: true }],
    criteria: [{ id: "c1", requirement_id: "r1", text: "Configured check passes.", check_ids: ["tests"], required: true }],
  };
  try {
    return fn({ dir, repo, home, env, base, policyPath, policy });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function init(repo, policyPath, policy, force = false, env = process.env) {
  writeFileSync(policyPath, JSON.stringify(policy, null, 2));
  return initCompletionPolicy({ repo, policyPath, force, env });
}

test("private policy init validates ownership, stores outside the repo, and refuses overwrite without force", () => {
  withRepo(({ repo, env, policyPath, policy, home }) => {
    const first = init(repo, policyPath, policy, false, env);
    assert.ok(first.policyPath.startsWith(home));
    assert.equal(existsSync(first.policyPath), true);
    const wrong = { ...policy, repo: join(repo, "docs") };
    writeFileSync(policyPath, JSON.stringify(wrong));
    assert.throws(() => initCompletionPolicy({ repo, policyPath, env }), /must match|repository root|Exercise|Git/i);
    const relativeCommand = { ...policy, checks: [{ ...policy.checks[0], command: ["node", "check.mjs"] }] };
    writeFileSync(policyPath, JSON.stringify(relativeCommand));
    assert.throws(() => initCompletionPolicy({ repo, policyPath, force: true, env }), /absolute executable/i);
    const unknownCriterion = { ...policy, criteria: [{ ...policy.criteria[0], check_ids: ["missing"] }] };
    writeFileSync(policyPath, JSON.stringify(unknownCriterion));
    assert.throws(() => initCompletionPolicy({ repo, policyPath, force: true, env }), /unknown check/i);
    assert.throws(() => init(repo, policyPath, policy, false, env), /already exists/i);
    const ledgerPath = join(completionStateDir(repo, env), "ledger.json");
    writeFileSync(ledgerPath, "{\"stale\":true}\n");
    const replaced = init(repo, policyPath, { ...policy, task: "JM-901" }, true, env);
    assert.equal(replaced.task, "JM-901");
    assert.equal(existsSync(ledgerPath), false, "replacing the policy clears the old retry ledger");
  });
});

test("low-risk complete work is approved with trusted revision binding and explicit strict-gate next step", () => {
  withRepo(({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Updated complete guide\n");
    const report = checkCompletion(repo, env);
    assert.equal(report.tool, "secondjudge_completion");
    assert.equal(report.mode, "candidate-runner");
    assert.equal(report.policy, "candidate");
    assert.equal(report.advisory, true);
    assert.match(report.completion_authority, /strict secondjudge_gate/i);
    assert.equal(report.action, "approve");
    assert.equal(report.risk, "low");
    assert.deepEqual(report.summary, { required_checks_passed: 1, required_checks_total: 1, required_criteria_passed: 1, required_criteria_total: 1, check_issues: 0, criterion_issues: 0 });
    assert.equal(report.checks.bound[0].revision.head, report.revision.head);
    assert.equal(report.checks.bound[0].provenance, undefined);
    assert.match(report.next_actions.join(" "), /secondjudge_gate/);
    assert.equal(report.task_completion_only, true);
    assert.equal(report.limitations.length >= 3, true);
    const ledgerPath = join(completionStateDir(repo, env), "ledger.json");
    assert.equal(existsSync(ledgerPath), true);
    const reused = checkCompletion(repo, env);
    assert.equal(reused.action, "approve");
    assert.equal(reused.ledger.reused, true);
    assert.equal(reused.ledger.attempts, 0);
  });
});

test("failed checks block with exact correction and cap three substantive attempts on the same revision", () => {
  withRepo(({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "FAIL broken change\n");
    const first = checkCompletion(repo, env);
    assert.equal(first.action, "block");
    assert.equal(first.summary.required_checks_passed, 0);
    assert.match(first.next_actions.join(" "), /Fix required check 'tests'/);
    assert.match(first.next_actions.join(" "), /exits 0/);
    assert.equal(first.ledger.attempts, 1);
    const reused = checkCompletion(repo, env);
    assert.equal(reused.ledger.reused, true);
    assert.equal(reused.ledger.attempts, 1);
    writeFileSync(join(repo, "docs", "guide.md"), "FAIL broken change v2\n");
    const second = checkCompletion(repo, env);
    assert.equal(second.ledger.reused, false);
    assert.equal(second.ledger.attempts, 2);
    writeFileSync(join(repo, "docs", "guide.md"), "FAIL broken change v3\n");
    const third = checkCompletion(repo, env);
    assert.equal(third.ledger.attempts, 3);
    assert.equal(third.ledger.exhausted, true);
    assert.equal(third.ledger.blocker.code, "evaluation_limit_reached");
    assert.match(third.next_actions.join(" "), /changed diff with new evidence/i);
    const fourth = checkCompletion(repo, env);
    assert.equal(fourth.ledger.reused, true);
    assert.equal(fourth.ledger.attempts, 3);
  });
});

test("moderate code requires focused review and sensitive auth paths require human authorization", () => {
  withRepo(({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 2;\n");
    const moderate = checkCompletion(repo, env);
    assert.equal(moderate.risk, "moderate");
    assert.equal(moderate.action, "review");
    assert.equal(moderate.privileged_authorization_required, false);
    assert.match(moderate.next_actions.join(" "), /focused code review/i);
    writeFileSync(join(repo, "src", "auth", "session.js"), "export const session = false;\n");
    const high = checkCompletion(repo, env);
    assert.equal(high.risk, "high");
    assert.equal(high.action, "review");
    assert.equal(high.privileged_authorization_required, true);
    assert.match(high.next_actions.join(" "), /explicit human authorization/i);
    assert.match(high.next_actions.join(" "), /never authorizes deployment/i);
  });
});

test("a checkout changed by a check is rejected as stale instead of being approved", () => {
  withRepo(({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "check.mjs"), readFileSync(join(repo, "check.mjs"), "utf8").replace("const mode = process.argv[2] ?? 'docs';", "const mode = 'unstable';"));
    const report = checkCompletion(repo, env);
    assert.equal(report.action, "block");
    assert.ok(report.reasons.some((reason) => /changed while configured checks were running/i.test(reason)));
    assert.equal(report.blocking_findings[0].code, "repository_changed_during_checks");
    assert.match(report.next_actions.join(" "), /Rerun/i);
  });
});

test("missing configured executable fails closed with an exit-status correction, not an approval", () => {
  withRepo(({ dir, repo, env, policyPath, policy }) => {
    init(repo, policyPath, { ...policy, checks: [{ ...policy.checks[0], command: [join(dir, "does-not-exist.exe")] }] }, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Updated\n");
    const report = checkCompletion(repo, env);
    assert.equal(report.action, "block");
    assert.ok(report.checks.issues.some((issue) => issue.code === "missing_exit_status"));
    assert.match(report.next_actions.join(" "), /exit status/i);
  });
});

test("CLI init and check return JSON and exit nonzero for missing scope", () => {
  withRepo(({ repo, env, policyPath, policy }) => {
    writeFileSync(policyPath, JSON.stringify(policy));
    const initialized = spawnSync(process.execPath, [cli, "completion", "init", repo, policyPath], { cwd: root, env, encoding: "utf8" });
    assert.equal(initialized.status, 0, initialized.stderr);
    assert.equal(JSON.parse(initialized.stdout).command, "init");
    writeFileSync(join(repo, "docs", "guide.md"), "Updated via CLI\n");
    const checked = spawnSync(process.execPath, [cli, "completion", "check", repo], { cwd: root, env, encoding: "utf8" });
    assert.equal(checked.status, 0, checked.stderr);
    const report = JSON.parse(checked.stdout);
    assert.equal(report.tool, "secondjudge_completion");
    assert.equal(report.action, "approve");
    const missing = spawnSync(process.execPath, [cli, "completion", "check"], { cwd: root, env, encoding: "utf8" });
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Usage:/);
  });
});