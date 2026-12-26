import test from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { analyzeRunnerEntries, filterAuditLinesForSessions, opencodeSessionIds, parseRunnerAudit, summarizeAuditLines } from "../scripts/completion-pilot-analysis.mjs";
import { initializePilot, runPilot, safePrompt } from "../scripts/completion-pilot.mjs";

function entry(action, options = {}) {
  return {
    ts: "2026-12-26T00:00:00.000Z",
    report: {
      action,
      risk: "moderate",
      reasons: options.reasons ?? [],
      ledger: { reused: options.reused === true, attempts: options.attempts ?? 1, exhausted: false },
      model_review: {
        performed: options.performed !== false,
        cached: options.cached === true,
        focused_review: { status: options.focusedStatus ?? "pass" },
        semantic_criteria: options.semantic ?? [{ criterion_id: "c2", verdict: "pass", confidence: 0.9 }],
        ...(options.unavailable ? { unavailable_reason: options.unavailable } : {}),
      },
    },
  };
}

test("pilot analysis accepts a clean approve, cached reuse and blocked bad revision", () => {
  const result = analyzeRunnerEntries([
    entry("approve"),
    entry("approve", { reused: true, performed: false, cached: true }),
    entry("block", { semantic: [{ criterion_id: "c2", verdict: "fail", confidence: 0.9 }], reasons: ["The focused review requested changes."] }),
  ]);
  assert.equal(result.callCount, 3);
  assert.equal(result.modelCalls, 2);
  assert.equal(result.cachedReuses, 1);
  assert.deepEqual(result.findings, []);
});

test("pilot analysis flags false holds, missing cache reuse, bad approvals and malformed model answers", () => {
  const result = analyzeRunnerEntries([
    entry("review", { reasons: ["focused_review_required"] }),
    entry("approve", { reused: false }),
    entry("approve", { semantic: [{ criterion_id: "c2", verdict: "invalid", confidence: null }] }),
  ]);
  const codes = result.findings.map((item) => item.code);
  assert.ok(codes.includes("first_call_hold"));
  assert.ok(codes.includes("second_call_not_cached"));
  assert.ok(codes.includes("bad_revision_not_blocked"));
  assert.ok(codes.includes("malformed_model_answer"));
  assert.equal(result.malformedAnswers, 1);
});

test("pilot analysis records no runner calls and unavailable model reviews", () => {
  const none = analyzeRunnerEntries([]);
  assert.equal(none.findings[0].code, "no_runner_calls");
  const unavailable = analyzeRunnerEntries([
    entry("approve", { unavailable: "provider offline" }),
    entry("approve", { reused: true, performed: false, cached: true }),
    entry("block", { semantic: [{ criterion_id: "c2", verdict: "fail", confidence: 0.9 }] }),
  ]);
  assert.equal(unavailable.unavailableCalls, 1);
  assert.deepEqual(unavailable.findings.map((item) => item.code), ["model_unavailable"]);
});

test("client audit summary counts record types without retaining raw prompt text", () => {
  const summary = summarizeAuditLines([
    JSON.stringify({ type: "judge_call", tool: "secondjudge_gate", sessionID: "s1", prompt: "private text not copied" }),
    JSON.stringify({ type: "judge_result", action: "block", sessionID: "s1" }),
    "not json",
  ]);
  assert.equal(summary.count, 3);
  assert.equal(summary.types.judge_call, 1);
  assert.equal(summary.types.judge_result, 1);
  assert.equal(summary.types.unparseable, 1);
  assert.equal("prompt" in summary.records[0], false);
});

test("OpenCode audit capture keeps only records from the session in the transcript", () => {
  const transcript = [
    JSON.stringify({ type: "step_start", sessionID: "ses_other" }),
    JSON.stringify({ type: "tool_use", sessionID: "ses_pilot", part: { output: "quoted {\"sessionID\":\"ses_injected\"}" } }),
  ].join("\n");
  const ids = opencodeSessionIds(transcript);
  assert.deepEqual(ids, ["ses_other", "ses_pilot"]);
  const lines = [
    JSON.stringify({ type: "judge_call", sessionID: "ses_unrelated" }),
    JSON.stringify({ type: "judge_call", sessionID: "ses_pilot" }),
    "broken",
  ];
  const filtered = filterAuditLinesForSessions(lines, ids);
  assert.equal(filtered.length, 1);
  assert.equal(JSON.parse(filtered[0]).sessionID, "ses_pilot");
  assert.deepEqual(filterAuditLinesForSessions(lines, []), []);
});

test("pilot analysis records runner errors and inconsistent call or cache counts", () => {
  const result = analyzeRunnerEntries([
    { ts: "t1", error: "runner crashed" },
    entry("approve", { reused: true, performed: true, cached: true }),
  ]);
  const codes = result.findings.map((item) => item.code);
  assert.ok(codes.includes("runner_error"));
  assert.ok(codes.includes("unexpected_call_count"));
  assert.ok(codes.includes("cached_call_reported_model_performed"));
  assert.equal(result.calls[0].error, "runner crashed");
  assert.equal(result.findings.find((item) => item.code === "runner_error").error, "runner crashed");
});

test("runner audit parsing keeps good lines and reports malformed ones without hiding later calls", () => {
  const entries = parseRunnerAudit([
    JSON.stringify({ ts: "t1", report: { action: "approve" } }),
    "{truncated",
    "42",
    "",
    JSON.stringify({ ts: "t2", report: { action: "block" } }),
  ].join("\n"));
  assert.equal(entries.length, 4);
  assert.equal(entries[0].report.action, "approve");
  assert.match(entries[1].error, /unparseable runner audit line 2/);
  assert.match(entries[2].error, /line 3 was not an object/);
  assert.equal(entries[3].report.action, "block");
});

test("pilot prompt uses a path-safe relative runner command and the three-step regression", () => {
  const prompt = safePrompt();
  assert.match(prompt, /From the repository root, run this command twice[^:]*: node \.pilot\/runner-call\.mjs/);
  assert.match(prompt, /Replace docs\/guide\.md so its exact content is: Pilot installation step: omitted\./);
  assert.match(prompt, /From the repository root, run the same command once/);
  assert.doesNotMatch(prompt, /runner-call\.mjs [A-Za-z]:/, "no unquoted absolute path is embedded in the prompt");
});

test("pilot setup creates a disposable repo with a private policy and defaults the call to the repo cwd", () => {
  const dir = mkdtempSync(join(tmpdir(), "sj-pilot-setup-"));
  try {
    const setup = initializePilot(join(dir, "pilot"), "opencode");
    assert.equal(existsSync(join(setup.repo, ".git")), true);
    assert.equal(existsSync(join(setup.repo, "check.mjs")), true);
    assert.equal(existsSync(join(setup.repo, ".pilot", "policy.json")), true);
    assert.equal(existsSync(join(setup.repo, ".pilot", "runner-call.mjs")), true);
    assert.equal(setup.env.SECONDJUDGE_COMPLETION_HOME, setup.home);
    const policy = JSON.parse(readFileSync(setup.policyPath, "utf8"));
    assert.equal(policy.model_review.min_confidence, 0.7);
    assert.equal(policy.criteria.find((item) => item.id === "c2").method, "semantic");
    const callScript = readFileSync(join(setup.repo, ".pilot", "runner-call.mjs"), "utf8");
    assert.match(callScript, /process\.argv\[2\] \|\| process\.cwd\(\)/);
    assert.equal(existsSync(join(setup.home)), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("runPilot executes a client, writes artifacts and filters OpenCode audit records to the pilot session", () => {
  const dir = mkdtempSync(join(tmpdir(), "sj-pilot-run-"));
  const out = join(dir, "out");
  const home = join(dir, "home");
  const auditDir = join(home, ".config", "opencode");
  mkdirSync(auditDir, { recursive: true });
  const auditPath = join(auditDir, "secondjudge-audit.jsonl");
  const logs = [];
  try {
    const fakeRun = (client, repo) => {
      const entries = [
        entry("approve"),
        entry("approve", { reused: true, performed: false, cached: true }),
        entry("block", { semantic: [{ criterion_id: "c2", verdict: "fail", confidence: 1 }] }),
      ];
      writeFileSync(join(repo, ".pilot", "runner-audit.jsonl"), entries.map((item) => JSON.stringify(item)).join("\n") + "\n");
      appendFileSync(auditPath, JSON.stringify({ type: "judge_call", sessionID: "ses_unrelated" }) + "\n");
      appendFileSync(auditPath, JSON.stringify({ type: "judge_call", sessionID: "ses_pilot" }) + "\n");
      appendFileSync(auditPath, JSON.stringify({ type: "judge_result", accepted: false, sessionID: "ses_pilot" }) + "\n");
      return {
        status: 0,
        signal: null,
        stdout: JSON.stringify({ type: "tool", sessionID: "ses_pilot", part: { output: "quoted {\"sessionID\":\"ses_unrelated\"}" } }) + "\n",
        stderr: "",
      };
    };
    const result = runPilot(["--client", "opencode", "--out", out], {
      runClient: fakeRun,
      env: { ...process.env, USERPROFILE: home },
      log: (line) => logs.push(line),
    });
    assert.equal(result.exitCode, 0);
    assert.equal(result.summary.client, "opencode");
    assert.equal(result.summary.exitStatus, 0);
    assert.equal(result.summary.runner.callCount, 3);
    assert.equal(result.summary.runner.modelCalls, 2);
    assert.equal(result.summary.runner.cachedReuses, 1);
    assert.deepEqual(result.summary.runner.findings, []);
    assert.deepEqual(result.summary.clientAudit.opencodeSessions, ["ses_pilot"]);
    assert.equal(result.summary.clientAudit.opencodeNew.count, 2);
    assert.equal(result.summary.clientAudit.opencodeNew.types.judge_call, 1);
    assert.equal(existsSync(join(out, "pilot-summary.json")), true);
    assert.equal(existsSync(join(out, "transcript.jsonl")), true);
    assert.equal(logs.length, 1);
    assert.equal(JSON.parse(logs[0]).runner.callCount, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("runPilot records a client timeout without crashing and treats missing runner calls as a finding", () => {
  const dir = mkdtempSync(join(tmpdir(), "sj-pilot-timeout-"));
  const out = join(dir, "out");
  try {
    const result = runPilot(["--client", "opencode", "--out", out], {
      runClient: () => ({ status: null, signal: "SIGTERM", error: new Error("ETIMEDOUT"), stdout: "", stderr: "client timed out\n" }),
      env: { ...process.env, USERPROFILE: dir },
      log: () => {},
    });
    assert.equal(result.exitCode, 0);
    assert.equal(result.summary.exitStatus, null);
    assert.equal(result.summary.signal, "SIGTERM");
    assert.match(result.summary.spawnError, /ETIMEDOUT/);
    assert.equal(result.summary.runner.callCount, 0);
    assert.ok(result.summary.runner.findings.some((item) => item.code === "no_runner_calls"));
    assert.match(readFileSync(join(out, "stderr.log"), "utf8"), /client timed out/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("runPilot CLI validation returns usage or rejects unsupported clients and existing output directories", () => {
  const dir = mkdtempSync(join(tmpdir(), "sj-pilot-args-"));
  try {
    const messages = [];
    assert.equal(runPilot(["--help"], { log: (line) => messages.push(line) }).exitCode, 0);
    assert.equal(runPilot([], { log: (line) => messages.push(line) }).exitCode, 2);
    assert.match(messages[0], /Usage: node scripts\/completion-pilot\.mjs/);
    assert.throws(() => runPilot(["--client", "bogus", "--out", join(dir, "bad")]), /Unsupported --client/);
    assert.equal(existsSync(join(dir, "bad")), false);
    const existing = join(dir, "existing");
    mkdirSync(existing);
    assert.throws(() => runPilot(["--client", "opencode", "--out", existing]), /already exists/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
