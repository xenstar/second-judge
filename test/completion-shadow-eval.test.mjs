import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeShadowAudit, compareShadow, readShadowAudit, recordShadowFeedback, runShadow } from "../dist/completion-shadow.js";
import { initCompletionPolicy } from "../dist/completion-runner.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = join(root, "dist", "index.js");

function git(repo, ...args) {
  const result = spawnSync("git", args, { cwd: repo, encoding: "utf8", windowsHide: true });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout.trim();
}

async function withRepo(fn) {
  const dir = mkdtempSync(join(tmpdir(), "sj-shadow-eval-"));
  const repo = join(dir, "repo");
  const home = join(dir, "home");
  const audit = join(dir, "secondjudge-audit.jsonl");
  mkdirSync(join(repo, "docs"), { recursive: true });
  mkdirSync(join(repo, "src"), { recursive: true });
  mkdirSync(home, { recursive: true });
  git(repo, "init", "-q");
  git(repo, "config", "user.email", "test@example.com");
  git(repo, "config", "user.name", "Test");
  writeFileSync(join(repo, "docs", "guide.md"), "Initial guide\n");
  writeFileSync(join(repo, "src", "feature.js"), "export const value = 1;\n");
  writeFileSync(join(repo, "check.mjs"), "import { readFileSync } from 'node:fs'; process.exit(readFileSync('docs/guide.md','utf8').includes('FAIL') ? 1 : 0);\n");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "initial");
  const base = git(repo, "rev-parse", "HEAD");
  const env = { ...process.env, SECONDJUDGE_COMPLETION_HOME: home };
  const policyPath = join(dir, "policy.json");
  const policy = {
    repo, base, task: "JM-SHADOW", target: "working-tree",
    request: "Update the guide and verify the check passes. Do not leak this raw request text.",
    requirements: [{ id: "r1", text: "The guide is updated and the check passes." }],
    checks: [{ id: "tests", name: "configured check", command: [process.execPath, join(repo, "check.mjs")], required: true }],
    criteria: [{ id: "c1", requirement_id: "r1", text: "Configured check passes.", check_ids: ["tests"], required: true }],
  };
  writeFileSync(policyPath, JSON.stringify(policy, null, 2));
  try {
    return await fn({ dir, repo, env, audit, policy, policyPath });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("shadow comparison classifies agreement, disagreements and unavailable strict results", () => {
  assert.equal(compareShadow({ kind: "gate", accepted: true }, "approve"), "agree_approve");
  assert.equal(compareShadow({ kind: "gate", accepted: true }, "block"), "strict_accept_candidate_hold");
  assert.equal(compareShadow({ kind: "gate", accepted: false }, "approve"), "candidate_approve_strict_hold");
  assert.equal(compareShadow({ kind: "gate", accepted: false }, "review"), "both_hold");
  assert.equal(compareShadow(undefined, "approve"), "unavailable");
});

test("shadow run records a sanitized explanatory outcome and handles a missing policy without throwing", async () => {
  await withRepo(async ({ repo, env, audit, policy, policyPath }) => {
    assert.equal(existsSync(audit), false);
    initCompletionPolicy({ repo, policyPath, env });
    writeFileSync(join(repo, "docs", "guide.md"), "Updated guide\n");
    const evaluated = await runShadow({ repo, env, audit, client: "codex", sessionID: "s-1", strict: { kind: "gate", accepted: false } });
    assert.equal(evaluated.status, "evaluated");
    assert.equal(evaluated.record.type, "shadow_result");
    assert.equal(evaluated.record.action, "approve");
    assert.equal(evaluated.record.comparison, "candidate_approve_strict_hold");
    assert.match(String(evaluated.record.id), /^[a-f0-9]{16}$/);
    assert.equal(evaluated.record.model_review.enabled, false);
    const lines = readShadowAudit(audit);
    assert.equal(lines.length, 1);
    const raw = readFileSync(audit, "utf8");
    assert.doesNotMatch(raw, /Do not leak this raw request text/);
    assert.doesNotMatch(raw, /diff --git/);
    assert.doesNotMatch(raw, /export const value/);

    rmSync(join(env.SECONDJUDGE_COMPLETION_HOME), { recursive: true, force: true });
    mkdirSync(env.SECONDJUDGE_COMPLETION_HOME, { recursive: true });
    const missing = await runShadow({ repo, env, audit, client: "opencode", sessionID: "s-2", strict: { kind: "gate", accepted: true } });
    assert.equal(missing.status, "error");
    assert.equal(missing.record.type, "shadow_error");
    assert.equal(missing.record.code, "policy_missing");
    assert.equal(missing.record.comparison, "unavailable");
    assert.equal(missing.record.advisory, true);
    const all = analyzeShadowAudit(readShadowAudit(audit));
    assert.equal(all.totals.shadowResults, 1);
    assert.equal(all.totals.shadowErrors, 1);
    assert.equal(all.totals.modelCalls, 0);
  });
});

test("shadow report counts model work, cache reuse, retries, disagreements and human feedback", () => {
  const rows = [
    { ts: "2026-12-26T00:00:00Z", type: "shadow_result", id: "a1", task: "T1", client: "codex", action: "approve", risk: "moderate", comparison: "candidate_approve_strict_hold", revision: { diff_digest: "d1" }, model_review: { performed: true, cached: false, focused_review: { status: "pass" }, semantic_criteria: [] }, ledger: { reused: false, attempts: 0, exhausted: false }, next_actions: ["No correction required."] },
    { ts: "2026-12-26T00:01:00Z", type: "shadow_result", id: "a2", task: "T1", client: "codex", action: "approve", risk: "moderate", comparison: "agree_approve", revision: { diff_digest: "d1" }, model_review: { performed: false, cached: true, focused_review: { status: "pass" }, semantic_criteria: [] }, ledger: { reused: true, attempts: 0, exhausted: false }, next_actions: ["No correction required."] },
    { ts: "2026-12-26T00:02:00Z", type: "shadow_result", id: "a3", task: "T2", client: "opencode", action: "block", risk: "moderate", comparison: "both_hold", revision: { diff_digest: "d2" }, model_review: { performed: true, cached: false, focused_review: { status: "invalid" }, semantic_criteria: [{ verdict: "invalid" }] }, ledger: { reused: false, attempts: 1, exhausted: false }, next_actions: ["Fix the failing criterion."] },
    { ts: "2026-12-26T00:03:00Z", type: "shadow_result", id: "a4", task: "T3", client: "codex", action: "review", risk: "high", comparison: "strict_accept_candidate_hold", revision: { diff_digest: "d3" }, model_review: { performed: false, cached: false, unavailable_reason: "offline", focused_review: { status: "not_run" }, semantic_criteria: [] }, ledger: { reused: false, attempts: 0, exhausted: false, blocker: {} }, next_actions: [] },
    { ts: "2026-12-26T00:04:00Z", type: "shadow_feedback", targetId: "a3", verdict: "correction_useful", note: "agent fixed it" },
    { ts: "2026-12-26T00:05:00Z", type: "shadow_feedback", targetId: "a3", verdict: "resolved_after_correction" },
    { ts: "2026-12-26T00:06:00Z", type: "shadow_feedback", targetId: "a1", verdict: "correct_approval" },
    { ts: "2026-12-26T00:07:00Z", type: "shadow_feedback", targetId: "a4", verdict: "false_hold" },
    { ts: "2026-12-26T00:08:00Z", type: "shadow_result", id: "a5", task: "T2", client: "opencode", action: "approve", risk: "moderate", comparison: "agree_approve", revision: { diff_digest: "d3" }, model_review: { performed: true, cached: false, focused_review: { status: "pass" }, semantic_criteria: [] }, ledger: { reused: false, attempts: 0, exhausted: false }, next_actions: ["No correction required."] },
    { ts: "2026-12-26T00:09:00Z", type: "shadow_feedback", targetId: "a5", verdict: "false_approval", note: "missed a defect" },
    "bad json",
  ];
  const report = analyzeShadowAudit(rows);
  assert.equal(report.totals.shadowResults, 5);
  assert.equal(report.totals.unparseable, 1);
  assert.equal(report.totals.modelCalls, 3);
  assert.equal(report.totals.cachedReuses, 1);
  assert.equal(report.totals.retryEvaluations, 1);
  assert.equal(report.totals.malformedAnswers, 1);
  assert.equal(report.totals.unavailableReviews, 1);
  assert.equal(report.disagreements.candidateApprovesWhileStrictHolds, 1);
  assert.equal(report.disagreements.candidateHoldsWhileStrictAccepts, 1);
  assert.deepEqual(report.quality.likelyRecoveries, ["a1"]);
  assert.deepEqual(report.quality.falseHolds, ["a4"]);
  assert.deepEqual(report.quality.falseApprovals, ["a5"]);
  assert.deepEqual(report.quality.confirmedCorrectApprovals, ["a1"]);
  assert.deepEqual(report.quality.resolvedAfterCorrection, ["a3"]);
  assert.deepEqual(report.quality.laterApprovedAfterBlock, [{ task: "T2", blockId: "a3", approveId: "a5" }]);
  assert.equal(report.quality.correctionsOffered, 1);
  assert.equal(report.quality.correctionUseful.length, 0, "latest feedback per target replaces earlier notes");
  assert.equal(report.feedback.correction_useful ?? 0, 0, "latest feedback per target replaces earlier notes");
  assert.equal(report.feedback.resolved_after_correction, 1);
});

test("completion shadow CLI runs an opted-in evaluation and writes the comparison record", async () => {
  await withRepo(async ({ repo, env, audit, policyPath }) => {
    initCompletionPolicy({ repo, policyPath, env });
    writeFileSync(join(repo, "docs", "guide.md"), "Updated guide through CLI\n");
    const result = spawnSync(process.execPath, [cli, "completion", "shadow", repo, "--audit", audit, "--client", "opencode", "--session", "cli-1", "--strict-accepted", "false"], { encoding: "utf8", windowsHide: true, env });
    assert.equal(result.status, 0, result.stderr);
    const parsed = JSON.parse(result.stdout);
    assert.equal(parsed.command, "shadow");
    assert.equal(parsed.status, "evaluated");
    assert.equal(parsed.record.type, "shadow_result");
    assert.equal(parsed.record.client, "opencode");
    assert.equal(parsed.record.comparison, "candidate_approve_strict_hold");
    const rows = readShadowAudit(audit);
    assert.equal(rows.length, 1);
    assert.equal(JSON.parse(rows[0]).strict.accepted, false);
  });
});

test("shadow feedback and report CLI validate input and work on a private audit file", async () => {
  await withRepo(async ({ dir, audit }) => {
    appendFileSync(audit, JSON.stringify({ ts: "2026-12-26T00:00:00Z", type: "shadow_result", id: "abc123", task: "T1", client: "opencode", action: "block", comparison: "both_hold", model_review: { performed: true, cached: false, focused_review: { status: "pass" }, semantic_criteria: [] }, ledger: { reused: false, attempts: 1, exhausted: false }, next_actions: ["Fix the check."] }) + "\n");
    const feedback = spawnSync(process.execPath, [cli, "completion", "shadow-feedback", "--audit", audit, "--id", "abc123", "--verdict", "correction_useful", "--note", "fixed in next turn"], { encoding: "utf8", windowsHide: true });
    assert.equal(feedback.status, 0, feedback.stderr);
    assert.equal(JSON.parse(feedback.stdout).record.verdict, "correction_useful");
    const out = join(dir, "report.json");
    const report = spawnSync(process.execPath, [cli, "completion", "shadow-report", "--audit", audit, "--out", out], { encoding: "utf8", windowsHide: true });
    assert.equal(report.status, 0, report.stderr);
    const parsed = JSON.parse(report.stdout);
    assert.equal(parsed.totals.shadowResults, 1);
    assert.equal(parsed.feedback.correction_useful, 1);
    assert.equal(JSON.parse(readFileSync(out, "utf8")).totals.shadowResults, 1);
    const missing = spawnSync(process.execPath, [cli, "completion", "shadow", join(dir, "repo")], { encoding: "utf8", windowsHide: true });
    assert.equal(missing.status, 2);
    assert.throws(() => recordShadowFeedback({ audit, id: "abc123", verdict: "unknown" }), /Feedback verdict must be one of/);
  });
});
