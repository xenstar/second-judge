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

async function withRepo(fn) {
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
    return await fn({ dir, repo, home, env, base, policyPath, policy });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function init(repo, policyPath, policy, force = false, env = process.env) {
  writeFileSync(policyPath, JSON.stringify(policy, null, 2));
  return initCompletionPolicy({ repo, policyPath, force, env });
}

test("private policy init validates ownership, stores outside the repo, and refuses overwrite without force", async () => {
  await withRepo(async ({ repo, env, policyPath, policy, home }) => {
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

test("low-risk complete work is approved with trusted revision binding and explicit strict-gate next step", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Updated complete guide\n");
    const report = await checkCompletion(repo, env);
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
    const reused = await checkCompletion(repo, env);
    assert.equal(reused.action, "approve");
    assert.equal(reused.ledger.reused, true);
    assert.equal(reused.ledger.attempts, 0);
  });
});

test("failed checks block with exact correction and cap three substantive attempts on the same revision", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "FAIL broken change\n");
    const first = await checkCompletion(repo, env);
    assert.equal(first.action, "block");
    assert.equal(first.summary.required_checks_passed, 0);
    assert.match(first.next_actions.join(" "), /Fix required check 'tests'/);
    assert.match(first.next_actions.join(" "), /exits 0/);
    assert.equal(first.ledger.attempts, 1);
    const reused = await checkCompletion(repo, env);
    assert.equal(reused.ledger.reused, true);
    assert.equal(reused.ledger.attempts, 1);
    writeFileSync(join(repo, "docs", "guide.md"), "FAIL broken change v2\n");
    const second = await checkCompletion(repo, env);
    assert.equal(second.ledger.reused, false);
    assert.equal(second.ledger.attempts, 2);
    writeFileSync(join(repo, "docs", "guide.md"), "FAIL broken change v3\n");
    const third = await checkCompletion(repo, env);
    assert.equal(third.ledger.attempts, 3);
    assert.equal(third.ledger.exhausted, true);
    assert.equal(third.ledger.blocker.code, "evaluation_limit_reached");
    assert.match(third.next_actions.join(" "), /changed diff with new evidence/i);
    const fourth = await checkCompletion(repo, env);
    assert.equal(fourth.ledger.reused, true);
    assert.equal(fourth.ledger.attempts, 3);
  });
});

test("moderate code requires focused review and sensitive auth paths require human authorization", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 2;\n");
    const moderate = await checkCompletion(repo, env);
    assert.equal(moderate.risk, "moderate");
    assert.equal(moderate.action, "review");
    assert.equal(moderate.privileged_authorization_required, false);
    assert.match(moderate.next_actions.join(" "), /focused code review/i);
    writeFileSync(join(repo, "src", "auth", "session.js"), "export const session = false;\n");
    const high = await checkCompletion(repo, env);
    assert.equal(high.risk, "high");
    assert.equal(high.action, "review");
    assert.equal(high.privileged_authorization_required, true);
    assert.match(high.next_actions.join(" "), /explicit human authorization/i);
    assert.match(high.next_actions.join(" "), /never authorizes deployment/i);
  });
});

test("a checkout changed by a check is rejected as stale instead of being approved", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "check.mjs"), readFileSync(join(repo, "check.mjs"), "utf8").replace("const mode = process.argv[2] ?? 'docs';", "const mode = 'unstable';"));
    const report = await checkCompletion(repo, env);
    assert.equal(report.action, "block");
    assert.ok(report.reasons.some((reason) => /changed while configured checks were running/i.test(reason)));
    assert.equal(report.blocking_findings[0].code, "repository_changed_during_checks");
    assert.match(report.next_actions.join(" "), /Rerun/i);
  });
});

test("missing configured executable fails closed with an exit-status correction, not an approval", async () => {
  await withRepo(async ({ dir, repo, env, policyPath, policy }) => {
    init(repo, policyPath, { ...policy, checks: [{ ...policy.checks[0], command: [join(dir, "does-not-exist.exe")] }] }, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Updated\n");
    const report = await checkCompletion(repo, env);
    assert.equal(report.action, "block");
    assert.ok(report.checks.issues.some((issue) => issue.code === "missing_exit_status"));
    assert.match(report.next_actions.join(" "), /exit status/i);
  });
});

test("CLI init and check return JSON and exit nonzero for missing scope", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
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

function scoreAnswer(score, confidence = 0.9, probabilities) {
  return { score, confidence, ...(probabilities ? { probabilities } : {}) };
}

function passChoice(choice, confidence = 0.9, keys = ["pass", "fail", "unresolved"]) {
  const rest = (1 - confidence) / (keys.length - 1);
  return {
    choice,
    confidence,
    probabilities: Object.fromEntries(keys.map((key) => [key, key === choice ? confidence : rest])),
  };
}

test("policy rejects semantic criteria without explicit opt-in and keeps model review off by default", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const semanticWithoutOptIn = {
      ...policy,
      criteria: [{ id: "c1", requirement_id: "r1", text: "The guide explains the change.", method: "semantic", required: true }],
    };
    writeFileSync(policyPath, JSON.stringify(semanticWithoutOptIn));
    assert.throws(() => initCompletionPolicy({ repo, policyPath, env }), /semantic_criteria=true/i);
    init(repo, policyPath, policy, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Updated default deterministic guide\n");
    const report = await checkCompletion(repo, env, {
      reviewer: { async ask() { throw new Error("model must not be called when model_review is absent"); } },
    });
    assert.equal(report.action, "approve");
    assert.equal(report.model_review.enabled, false);
    assert.equal(report.model_review.performed, false);
    assert.equal(report.model_review.model, null);
    assert.equal(report.model_review.focused_review.status, "not_run");
    assert.match(report.limitations.join(" "), /Model review is disabled by this owner policy/i);
  });
});

test("opt-in focused review approves moderate code, reuses cached review, and blocks malformed or real findings", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const focusedPolicy = { ...policy, model_review: { focused_review: true, semantic_criteria: false, model: "test/focused", min_confidence: 0.7 } };
    init(repo, policyPath, focusedPolicy, false, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 2;\n");
    const responses = [
      {
        focused_correctness: scoreAnswer(1.96, 0.92, { 0: 0.01, 1: 0.02, 2: 0.97 }),
        focused_spec_match: scoreAnswer(1.9, 0.88, { 0: 0.02, 1: 0.06, 2: 0.92 }),
        focused_test_gap: scoreAnswer(0.05, 0.95, { 0: 0.96, 1: 0.03, 2: 0.01 }),
      },
      {}, // malformed on a later revision
      {
        focused_correctness: scoreAnswer(0.04, 0.95, { 0: 0.97, 1: 0.02, 2: 0.01 }),
        focused_spec_match: scoreAnswer(0.04, 0.94, { 0: 0.97, 1: 0.02, 2: 0.01 }),
        focused_test_gap: scoreAnswer(1.96, 0.93, { 0: 0.01, 1: 0.02, 2: 0.97 }),
      },
    ];
    let calls = 0;
    const seen = [];
    const reviewer = {
      async ask(state, questions, model) {
        calls += 1;
        seen.push({ state, questions, model });
        return { answers: responses.shift() ?? {}, model };
      },
    };
    const passed = await checkCompletion(repo, env, { reviewer });
    assert.equal(passed.action, "approve");
    assert.equal(passed.risk, "moderate");
    assert.equal(passed.model_review.enabled, true);
    assert.equal(passed.model_review.performed, true);
    assert.equal(passed.model_review.cached, false);
    assert.equal(passed.model_review.model, "test/focused");
    assert.equal(passed.model_review.focused_review.status, "pass");
    assert.equal(passed.model_review.focused_review.confidence, 0.88);
    assert.equal(passed.model_review.focused_review.scores.correctness, 1.96);
    assert.equal(passed.model_review.focused_review.scores.spec_match, 1.9);
    assert.equal(passed.model_review.focused_review.scores.test_gap, 0.05);
    assert.equal(calls, 1);
    assert.equal(seen[0].model, "test/focused");
    assert.ok(seen[0].questions.focused_correctness);
    assert.equal(seen[0].questions.focused_confidence, undefined);
    assert.match(seen[0].state.patch, /value = 2/);
    assert.match(passed.limitations.join(" "), /Model review is opt-in and advisory/i);

    const cached = await checkCompletion(repo, env, { reviewer });
    assert.equal(cached.action, "approve");
    assert.equal(cached.ledger.reused, true);
    assert.equal(cached.model_review.cached, true);
    assert.equal(cached.model_review.performed, false);
    assert.equal(cached.model_review.focused_review.status, "pass");
    assert.equal(cached.model_review.focused_review.confidence, 0.88);
    assert.equal(cached.model_review.focused_review.scores.spec_match, 1.9);
    assert.equal(calls, 1, "cached revision must not call the model again");

    // A ledger written before model reviews were persisted still reuses the
    // stored decision without calling the model; only the old report detail is absent.
    const ledgerPath = join(completionStateDir(repo, env), "ledger.json");
    const ledger = JSON.parse(readFileSync(ledgerPath, "utf8"));
    for (const entry of Object.values(ledger.entries)) delete entry.model_review;
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");
    const legacyCached = await checkCompletion(repo, env, { reviewer });
    assert.equal(legacyCached.action, "approve");
    assert.equal(legacyCached.ledger.reused, true);
    assert.equal(legacyCached.model_review.cached, true);
    assert.equal(legacyCached.model_review.focused_review.status, "not_run");
    assert.equal(calls, 1, "an older cached ledger must not call the model again");

    // Corrupted stored report data is ignored rather than crashing the cached run.
    const damagedLedger = JSON.parse(readFileSync(ledgerPath, "utf8"));
    for (const entry of Object.values(damagedLedger.entries)) entry.model_review = { enabled: true, focused_review: null, semantic_criteria: [null] };
    writeFileSync(ledgerPath, JSON.stringify(damagedLedger, null, 2) + "\n");
    const damagedCached = await checkCompletion(repo, env, { reviewer });
    assert.equal(damagedCached.action, "approve");
    assert.equal(damagedCached.ledger.reused, true);
    assert.equal(damagedCached.model_review.cached, true);
    assert.equal(damagedCached.model_review.focused_review.status, "not_run");
    assert.equal(calls, 1, "a corrupted cached report must not call the model again");

    writeFileSync(join(repo, "src", "feature.js"), "export const value = 3;\n");
    const malformed = await checkCompletion(repo, env, { reviewer });
    assert.equal(malformed.action, "block");
    assert.equal(malformed.model_review.focused_review.status, "invalid");
    assert.ok(malformed.reasons.some((reason) => /malformed/i.test(reason)));
    assert.match(malformed.next_actions.join(" "), /malformed or incomplete/i);
    assert.equal(calls, 2);

    writeFileSync(join(repo, "src", "feature.js"), "export const value = 4;\n");
    const failed = await checkCompletion(repo, env, { reviewer });
    assert.equal(failed.action, "block");
    assert.equal(failed.model_review.focused_review.status, "changes_requested");
    assert.ok(failed.reasons.some((reason) => /focused review requested changes/i.test(reason)));
    const actions = failed.next_actions.join(" ");
    assert.match(actions, /functionally incorrect/i);
    assert.match(actions, /does not accomplish the requested task/i);
    assert.match(actions, /risky path/i);
    assert.equal(calls, 3);
  });
});

test("high-risk changes still require strict review and human authorization even when focused review is enabled", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const focusedPolicy = { ...policy, model_review: { focused_review: true, semantic_criteria: false, model: "test/focused" } };
    init(repo, policyPath, focusedPolicy, false, env);
    writeFileSync(join(repo, "src", "auth", "session.js"), "export const session = false;\n");
    const report = await checkCompletion(repo, env, {
      reviewer: { async ask() { throw new Error("focused review must not be used for high risk"); } },
    });
    assert.equal(report.risk, "high");
    assert.equal(report.action, "review");
    assert.equal(report.model_review.performed, false);
    assert.match(report.next_actions.join(" "), /strict review/i);
    assert.match(report.next_actions.join(" "), /explicit human authorization/i);
  });
});

test("semantic criteria use bounded diff evidence and pass, fail, unresolved or malformed answers cannot approve", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const semanticPolicy = {
      ...policy,
      criteria: [
        { id: "c1", requirement_id: "r1", text: "Configured check passes.", check_ids: ["tests"], required: true },
        { id: "c2", requirement_id: "r1", text: "The guide explains the new installation step.", method: "semantic", required: true },
      ],
      model_review: { focused_review: false, semantic_criteria: true, model: "test/semantic", min_confidence: 0.7 },
    };
    init(repo, policyPath, semanticPolicy, false, env);
    const responses = [
      { criterion_c2: passChoice("pass", 0.9) },
      { criterion_c2: passChoice("fail", 0.9) },
      { criterion_c2: passChoice("unresolved", 0.9) },
      { criterion_c2: passChoice("pass", 0.55) },
      { criterion_c2: { choice: "pass" } },
    ];
    const seen = [];
    const reviewer = {
      async ask(state, questions) {
        seen.push({ state, questions });
        return { answers: responses.shift() ?? {} };
      },
    };

    writeFileSync(join(repo, "docs", "guide.md"), "Install using the documented command.\n");
    const passed = await checkCompletion(repo, env, { reviewer });
    assert.equal(passed.action, "approve");
    assert.equal(passed.model_review.performed, true);
    assert.equal(passed.model_review.semantic_criteria[0].verdict, "pass");
    assert.equal(passed.model_review.semantic_criteria[0].confidence, 0.9);
    assert.equal(passed.criteria.results.find((item) => item.id === "c2").status, "pass");
    assert.ok(seen[0].questions.criterion_c2);
    assert.match(seen[0].state.patch, /docs\/guide\.md/);
    assert.equal(seen[0].state.patch_truncated, false);

    const cached = await checkCompletion(repo, env, { reviewer });
    assert.equal(cached.action, "approve");
    assert.equal(cached.ledger.reused, true);
    assert.equal(cached.model_review.cached, true);
    assert.equal(cached.model_review.semantic_criteria[0].verdict, "pass");
    assert.equal(cached.model_review.semantic_criteria[0].confidence, 0.9);
    assert.equal(seen.length, 1, "cached semantic decision must not call the model again");

    init(repo, policyPath, semanticPolicy, true, env);
    writeFileSync(join(repo, "docs", "guide.md"), "A guide without the install step.\n");
    const failed = await checkCompletion(repo, env, { reviewer });
    assert.equal(failed.action, "block");
    assert.equal(failed.model_review.semantic_criteria[0].verdict, "fail");
    assert.equal(failed.criteria.results.find((item) => item.id === "c2").status, "fail");
    assert.match(failed.next_actions.join(" "), /acceptance criterion 'c2'/i);
    assert.ok(failed.criteria.issues.some((issue) => issue.criterionId === "c2" && issue.code === "criterion_failed"));

    init(repo, policyPath, semanticPolicy, true, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Maybe install it somehow.\n");
    const unresolved = await checkCompletion(repo, env, { reviewer });
    assert.equal(unresolved.action, "block");
    assert.equal(unresolved.model_review.semantic_criteria[0].verdict, "unresolved");
    assert.equal(unresolved.criteria.results.find((item) => item.id === "c2").status, "unknown");
    assert.ok(unresolved.criteria.issues.some((issue) => issue.criterionId === "c2" && issue.code === "criterion_unverified"));
    assert.match(unresolved.next_actions.join(" "), /Resolve semantic criterion 'c2'/i);

    init(repo, policyPath, semanticPolicy, true, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Install with low-confidence wording.\n");
    const lowConfidence = await checkCompletion(repo, env, { reviewer });
    assert.equal(lowConfidence.action, "block");
    assert.equal(lowConfidence.model_review.semantic_criteria[0].verdict, "unresolved");
    assert.match(lowConfidence.model_review.semantic_criteria[0].reason, /below the required minimum 0.7/i);

    init(repo, policyPath, semanticPolicy, true, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Install with malformed review answer.\n");
    const malformed = await checkCompletion(repo, env, { reviewer });
    assert.equal(malformed.action, "block");
    assert.equal(malformed.model_review.semantic_criteria[0].verdict, "invalid");
    assert.ok(malformed.criteria.issues.some((issue) => issue.criterionId === "c2" && issue.code === "invalid_criterion_response"));
    assert.match(malformed.next_actions.join(" "), /malformed or incomplete/i);

    // A high selected-label probability cannot override a lower reported confidence.
    init(repo, policyPath, semanticPolicy, true, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Install with a capped confidence answer.\n");
    responses.push({ criterion_c2: { ...passChoice("pass", 0.95), confidence: 0.5 } });
    const capped = await checkCompletion(repo, env, { reviewer });
    assert.equal(capped.action, "block");
    assert.equal(capped.model_review.semantic_criteria[0].verdict, "unresolved");
    assert.equal(capped.model_review.semantic_criteria[0].confidence, 0.5);
    assert.match(capped.model_review.semantic_criteria[0].reason, /below the required minimum 0.7/i);
    assert.equal(seen.length, 6);
  });
});

test("transient model unavailability fails closed, does not spend a retry attempt, and later work is cached by revision", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const focusedPolicy = { ...policy, model_review: { focused_review: true, semantic_criteria: false, model: "test/unavailable" } };
    init(repo, policyPath, focusedPolicy, false, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 9;\n");
    let calls = 0;
    let available = false;
    const reviewer = {
      async ask() {
        calls += 1;
        if (!available) throw new Error("offline network failure sk-test-should-not-leak-12345678");
        return { answers: { focused_correctness: scoreAnswer(0.04, 0.95, { 0: 0.97, 1: 0.02, 2: 0.01 }), focused_spec_match: scoreAnswer(1.96, 0.95, { 0: 0.01, 1: 0.02, 2: 0.97 }), focused_test_gap: scoreAnswer(0.04, 0.95, { 0: 0.97, 1: 0.02, 2: 0.01 }) } };
      },
    };
    const unavailable = await checkCompletion(repo, env, { reviewer });
    assert.equal(unavailable.action, "review");
    assert.deepEqual(unavailable.reasons, ["model_review_unavailable"]);
    assert.equal(unavailable.model_review.performed, false);
    assert.match(unavailable.model_review.unavailable_reason, /offline network failure/i);
    assert.doesNotMatch(unavailable.model_review.unavailable_reason, /sk-test-should-not-leak/);
    assert.equal(unavailable.ledger.attempts, 0);
    assert.equal(unavailable.ledger.exhausted, false);
    assert.match(unavailable.next_actions.join(" "), /not counted against the retry limit/i);
    assert.equal(existsSync(join(completionStateDir(repo, env), "ledger.json")), false, "an unavailable model must not consume or create a ledger entry");
    assert.equal(calls, 1);

    available = true;
    const blocked = await checkCompletion(repo, env, { reviewer });
    assert.equal(blocked.action, "block");
    assert.equal(blocked.model_review.performed, true);
    assert.equal(blocked.model_review.focused_review.status, "changes_requested");
    assert.equal(blocked.ledger.reused, false);
    assert.equal(blocked.ledger.attempts, 1);
    assert.equal(calls, 2);

    const reused = await checkCompletion(repo, env, { reviewer });
    assert.equal(reused.action, "block");
    assert.equal(reused.ledger.reused, true);
    assert.equal(reused.ledger.attempts, 1);
    assert.equal(calls, 2, "identical revision reuses the stored model-backed result");
  });
});

test("focused review rejects contradictory score distributions, missing confidence, and the unresolved middle band", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const focusedPolicy = { ...policy, model_review: { focused_review: true, semantic_criteria: false, model: "test/focused", min_confidence: 0.7 } };
    init(repo, policyPath, focusedPolicy, false, env);
    const good = {
      focused_correctness: scoreAnswer(1.96, 0.92, { 0: 0.01, 1: 0.02, 2: 0.97 }),
      focused_spec_match: scoreAnswer(1.9, 0.88, { 0: 0.02, 1: 0.06, 2: 0.92 }),
      focused_test_gap: scoreAnswer(0.05, 0.95, { 0: 0.96, 1: 0.03, 2: 0.01 }),
    };
    const responses = [
      // Contradictory: the reported score does not match the distribution mean.
      { ...good, focused_correctness: scoreAnswer(1.96, 0.92, { 0: 0.5, 1: 0.5, 2: 0 }) },
      // Missing confidence cannot satisfy min_confidence.
      { ...good, focused_spec_match: { score: 1.9, probabilities: { 0: 0.02, 1: 0.06, 2: 0.92 } } },
      // Middle correctness is deliberately unresolved, never approved.
      { ...good, focused_correctness: scoreAnswer(1.0, 0.92, { 0: 0.1, 1: 0.8, 2: 0.1 }) },
    ];
    const reviewer = { async ask() { return { answers: responses.shift() ?? {} }; } };

    writeFileSync(join(repo, "src", "feature.js"), "export const value = 10;\n");
    const contradictory = await checkCompletion(repo, env, { reviewer });
    assert.equal(contradictory.action, "block");
    assert.equal(contradictory.model_review.focused_review.status, "invalid");
    assert.equal(contradictory.model_review.focused_review.scores.correctness, null);

    writeFileSync(join(repo, "src", "feature.js"), "export const value = 11;\n");
    const noConfidence = await checkCompletion(repo, env, { reviewer });
    assert.equal(noConfidence.action, "review");
    assert.equal(noConfidence.model_review.focused_review.status, "unresolved");
    assert.equal(noConfidence.model_review.focused_review.confidence, null);
    assert.equal(noConfidence.model_review.focused_review.scores.spec_match, 1.9);
    assert.match(noConfidence.next_actions.join(" "), /unresolved.*spec match 1\.9/i);

    init(repo, policyPath, focusedPolicy, true, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 12;\n");
    const middle = await checkCompletion(repo, env, { reviewer });
    assert.equal(middle.action, "review");
    assert.equal(middle.model_review.focused_review.status, "unresolved");
    assert.equal(middle.model_review.focused_review.scores.correctness, 1);
    assert.match(middle.next_actions.join(" "), /correctness 1/i);

    // Exact pass boundaries: correctness/spec-match 1.5 and test-gap 0.5 with
    // confidence equal to the 0.7 minimum must approve.
    init(repo, policyPath, focusedPolicy, true, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 13;\n");
    responses.push({
      focused_correctness: scoreAnswer(1.5, 0.7, { 0: 0, 1: 0.5, 2: 0.5 }),
      focused_spec_match: scoreAnswer(1.5, 0.7, { 0: 0, 1: 0.5, 2: 0.5 }),
      focused_test_gap: scoreAnswer(0.5, 0.7, { 0: 0.5, 1: 0.5, 2: 0 }),
    });
    const boundaryPass = await checkCompletion(repo, env, { reviewer });
    assert.equal(boundaryPass.action, "approve");
    assert.equal(boundaryPass.model_review.focused_review.status, "pass");
    assert.equal(boundaryPass.model_review.focused_review.confidence, 0.7);
    assert.equal(boundaryPass.model_review.focused_review.scores.spec_match, 1.5);
    assert.equal(boundaryPass.model_review.focused_review.scores.test_gap, 0.5);

    // Spec-match 0.5 is in the middle band and requests changes.
    init(repo, policyPath, focusedPolicy, true, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 14;\n");
    responses.push({ ...good, focused_spec_match: scoreAnswer(0.5, 0.9, { 0: 0.5, 1: 0.5, 2: 0 }) });
    const boundarySpec = await checkCompletion(repo, env, { reviewer });
    assert.equal(boundarySpec.action, "block");
    assert.equal(boundarySpec.model_review.focused_review.status, "changes_requested");
    assert.equal(boundarySpec.model_review.focused_review.scores.spec_match, 0.5);
    assert.match(boundarySpec.next_actions.join(" "), /does not accomplish|missed required detail/i);

    // Out-of-range score and confidence values are malformed, never rounded or clamped.
    init(repo, policyPath, focusedPolicy, true, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 15;\n");
    responses.push({ ...good, focused_correctness: scoreAnswer(2.01, 0.9) });
    const scoreBound = await checkCompletion(repo, env, { reviewer });
    assert.equal(scoreBound.action, "block");
    assert.equal(scoreBound.model_review.focused_review.status, "invalid");
    assert.equal(scoreBound.model_review.focused_review.scores.correctness, null);

    init(repo, policyPath, focusedPolicy, true, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 16;\n");
    responses.push({ ...good, focused_spec_match: scoreAnswer(1.9, 1.1, { 0: 0.02, 1: 0.06, 2: 0.92 }) });
    const confidenceBound = await checkCompletion(repo, env, { reviewer });
    assert.equal(confidenceBound.action, "block");
    assert.equal(confidenceBound.model_review.focused_review.status, "invalid");
    assert.equal(confidenceBound.model_review.focused_review.scores.spec_match, null);
  });
});

test("a change during focused review discards the stale approval without a ledger write or retry", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const focusedPolicy = { ...policy, model_review: { focused_review: true, semantic_criteria: false, model: "test/focused" } };
    init(repo, policyPath, focusedPolicy, false, env);
    writeFileSync(join(repo, "src", "feature.js"), "export const value = 2;\n");
    const good = {
      focused_correctness: scoreAnswer(1.96, 0.92, { 0: 0.01, 1: 0.02, 2: 0.97 }),
      focused_spec_match: scoreAnswer(1.9, 0.88, { 0: 0.02, 1: 0.06, 2: 0.92 }),
      focused_test_gap: scoreAnswer(0.05, 0.95, { 0: 0.96, 1: 0.03, 2: 0.01 }),
    };
    let calls = 0;
    const drifting = {
      async ask() {
        calls += 1;
        writeFileSync(join(repo, "docs", "guide.md"), "FAIL during review\n");
        return { answers: good };
      },
    };
    const ledgerPath = join(completionStateDir(repo, env), "ledger.json");
    const drifted = await checkCompletion(repo, env, { reviewer: drifting });
    assert.equal(drifted.action, "block");
    assert.equal(drifted.risk, "moderate");
    assert.deepEqual(drifted.reasons, ["Repository state changed or could not be verified after model review. Rerun the completion check against the final revision."]);
    assert.equal(drifted.blocking_findings[0].code, "repository_changed_during_model_review");
    assert.equal(drifted.model_review.performed, false);
    assert.equal(drifted.model_review.focused_review.status, "not_run");
    assert.equal(drifted.ledger.fingerprint, "");
    assert.equal(drifted.ledger.attempts, 0);
    assert.equal(drifted.ledger.reused, false);
    assert.equal(existsSync(ledgerPath), false, "a stale model judgment must not enter the ledger");
    assert.match(drifted.next_actions.join(" "), /discarded.*not cached.*did not spend a retry/i);

    writeFileSync(join(repo, "docs", "guide.md"), "Updated guide\n");
    const stable = {
      async ask() {
        calls += 1;
        return { answers: good };
      },
    };
    const approved = await checkCompletion(repo, env, { reviewer: stable });
    assert.equal(approved.action, "approve");
    assert.equal(approved.model_review.performed, true);
    assert.equal(existsSync(ledgerPath), true);
    const cached = await checkCompletion(repo, env, { reviewer: stable });
    assert.equal(cached.action, "approve");
    assert.equal(cached.ledger.reused, true);
    assert.equal(cached.model_review.cached, true);
    assert.equal(calls, 2, "the stale result was not reused and the stable approval was cached");
  });
});

test("a change during semantic criterion review discards the answer and leaves prior retry attempts untouched", async () => {
  await withRepo(async ({ repo, env, policyPath, policy }) => {
    const semanticPolicy = {
      ...policy,
      criteria: [
        { id: "c1", requirement_id: "r1", text: "Configured check passes.", check_ids: ["tests"], required: true },
        { id: "c2", requirement_id: "r1", text: "The guide contains the required sentence.", method: "semantic", required: true },
      ],
      model_review: { focused_review: false, semantic_criteria: true, model: "test/semantic", min_confidence: 0.7 },
    };
    init(repo, policyPath, semanticPolicy, false, env);
    writeFileSync(join(repo, "docs", "guide.md"), "Broken guide\n");
    const first = await checkCompletion(repo, env, {
      reviewer: { async ask() { return { answers: { criterion_c2: passChoice("fail", 0.9) } }; } },
    });
    assert.equal(first.action, "block");
    assert.equal(first.ledger.attempts, 1);
    const ledgerPath = join(completionStateDir(repo, env), "ledger.json");
    const beforeLedger = readFileSync(ledgerPath, "utf8");
    writeFileSync(join(repo, "docs", "guide.md"), "Updated guide\n");
    const drifting = {
      async ask() {
        writeFileSync(join(repo, "docs", "guide.md"), "FAIL during review\n");
        return { answers: { criterion_c2: passChoice("pass", 0.9) } };
      },
    };
    const drifted = await checkCompletion(repo, env, { reviewer: drifting });
    assert.equal(drifted.action, "block");
    assert.equal(drifted.blocking_findings[0].code, "repository_changed_during_model_review");
    assert.equal(drifted.model_review.performed, false);
    assert.equal(drifted.model_review.semantic_criteria[0].verdict, "not_run");
    assert.equal(drifted.ledger.fingerprint, "");
    assert.equal(drifted.ledger.attempts, 1, "the earlier unresolved attempt is retained without spending another");
    assert.equal(readFileSync(ledgerPath, "utf8"), beforeLedger, "the stale result is not added to the ledger");
    assert.equal(drifted.criteria.results.find((item) => item.id === "c2").status, "unknown");
    assert.match(drifted.next_actions.join(" "), /discarded.*not cached.*did not spend a retry/i);
  });
});

