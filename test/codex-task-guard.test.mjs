// Offline checks for the Codex Task Guard port: helper parity, persisted
// objective/prompt handling, local advisories and outcomes, capped drift
// checks with a mock transport, disable switches, Stop cleanup, report
// compatibility, and the real hook CLI path.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  auditFile,
  guardFile,
  isFollowUpPrompt,
  judgeAcceptance,
  loadGuardRecord,
  loadState,
  readAudit,
  runHook,
  runHookAsync,
  toolResponseFailed,
  toolResponseText,
} from "../plugins/secondjudge/scripts/gate.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pluginRoot = path.join(repoRoot, "plugins", "secondjudge");
const gatePath = path.join(pluginRoot, "scripts", "gate.mjs");
const reportPath = path.join(repoRoot, "examples", "opencode-gate", "task-guard-report.js");
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sj-codex-task-guard-"));

after(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

function envFor(name, extra = {}) {
  const home = path.join(tmpRoot, "homes", name);
  fs.mkdirSync(home, { recursive: true });
  const env = { ...process.env, SECONDJUDGE_GATE_HOME: home };
  for (const key of [
    "OPENROUTER_API_KEY",
    "SECONDJUDGE_GATE_STRICT",
    "SECONDJUDGE_TASK_GUARD",
    "SECONDJUDGE_TASK_GUARD_DRIFT",
    "SECONDJUDGE_TASK_GUARD_MODEL",
    "SECONDJUDGE_TASK_GUARD_MAX_REQUESTS",
    "SECONDJUDGE_TASK_GUARD_MAX_TOKENS",
    "SECONDJUDGE_TASK_GUARD_MAX_LATENCY_MS",
    "SECONDJUDGE_TASK_GUARD_MAX_ATTEMPTS",
    "SECONDJUDGE_TASK_GUARD_REQUEST_TIMEOUT_MS",
  ]) {
    delete env[key];
  }
  return { ...env, ...extra };
}

function makeProject(name) {
  const root = path.join(tmpRoot, "projects", name);
  fs.mkdirSync(path.join(root, "backlog", "tasks"), { recursive: true });
  fs.writeFileSync(path.join(root, "backlog", "config.yml"), "project_name: demo\nstatuses: [To Do, In Progress, Done]\n", "utf8");
  return root;
}

function submit(sid, prompt, env, turnId = "turn-1") {
  return runHook("user-prompt-submit", { session_id: sid, cwd: repoRoot, prompt, turn_id: turnId }, env);
}

function failPayload(sid, name = "node missing.js") {
  return {
    session_id: sid,
    cwd: repoRoot,
    tool_name: "shell",
    tool_input: { command: name },
    tool_response: { output: "Error: ENOENT " + name, metadata: { exit_code: 1 } },
  };
}

function okPayload(sid, name = "echo ok") {
  return {
    session_id: sid,
    cwd: repoRoot,
    tool_name: "shell",
    tool_input: { command: name },
    tool_response: { output: "ok", metadata: { exit_code: 0 } },
  };
}

function writeTranscript(name, records) {
  const file = path.join(tmpRoot, "transcripts", name + ".jsonl");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, records.map((record) => JSON.stringify(record)).join("\n") + "\n", "utf8");
  return file;
}

test("Codex Task Guard helper copies stay byte-identical to the OpenCode sources", () => {
  for (const file of ["task-guard.js", "task-guard-decision.js"]) {
    const codex = fs.readFileSync(path.join(pluginRoot, "scripts", file));
    const openCode = fs.readFileSync(path.join(repoRoot, "examples", "opencode-gate", "secondjudge", file));
    assert.deepEqual(codex, openCode, file + " drifted from examples/opencode-gate");
  }
  const hooks = JSON.parse(fs.readFileSync(path.join(pluginRoot, "hooks", "hooks.json"), "utf8"));
  const post = hooks.hooks.PostToolUse.flatMap((group) => group.hooks || []);
  assert.equal(post.some((hook) => hook.command.includes("post-tool-use") && hook.timeout >= 15), true);
});

test("Task Guard response helpers and follow-up detection cover Codex payload shapes", () => {
  assert.equal(toolResponseFailed({ output: "bad", metadata: { exit_code: 1 } }), true);
  assert.equal(toolResponseFailed({ output: "ok", metadata: { exit_code: 0 } }), false);
  assert.equal(toolResponseFailed({ isError: true }), true);
  assert.equal(toolResponseFailed("plain output"), false);
  assert.equal(toolResponseFailed("Chunk ID: 91a27d\nProcess exited with code 1\nOriginal token count: 4\nOutput:\ntg-self-test\n"), true);
  assert.equal(toolResponseFailed("Process exited with code 0\nOutput:\nok\n"), false);
  assert.equal(toolResponseFailed({ output: "Process exited with code 1\nOutput:\ntg-self-test\n" }), true);
  assert.equal(toolResponseFailed({ content: [{ type: "text", text: "Process exited with code 2" }] }), false);
  assert.equal(toolResponseFailed('{"output":"Process exited with code 1"}'), false);
  assert.equal(toolResponseFailed("diff --git a/x b/x\n+Process exited with code 1\nOutput:\nexample\n"), false);
  assert.equal(toolResponseText("plain"), "plain");
  assert.equal(toolResponseText({ output: "out", metadata: { exit_code: 0 } }), "out");
  assert.equal(toolResponseText({ output: { output: "nested" } }), "nested");
  assert.equal(toolResponseText({ content: [{ text: "a" }, { text: "b" }] }), "a\nb");
  assert.equal(isFollowUpPrompt("continue"), true);
  assert.equal(isFollowUpPrompt("now refactor the parser"), false);
});

test("PostToolUse records accepted, incomplete, and failed gate/verify results", () => {
  const env = envFor("judge-results", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  const gate = {
    tool: "secondjudge_gate",
    action: "auto",
    review: { status: "ok" },
    verification: { summary: { invalid_response: 0 } },
  };
  assert.equal(judgeAcceptance("gate", "Logs:\n" + JSON.stringify(gate)).accepted, true);
  assert.equal(
    judgeAcceptance("verify", { content: [{ type: "text", text: "Logs:\n" + JSON.stringify({ results: [{ verdict: "verified", action: "auto" }] }) }] }).accepted,
    true
  );
  assert.deepEqual(
    judgeAcceptance("verify", { output: JSON.stringify({ verified: 6, contradicted: 0, unsupported: 0, needs_review: 4 }) }),
    { accepted: false, reason: "missing_claim_results" }
  );
  assert.equal(
    judgeAcceptance("verify", { isError: true, output: "Error: invalid arguments" }).reason,
    "error_result"
  );

  runHook(
    "post-tool-use",
    {
      session_id: "s-gate-result",
      cwd: repoRoot,
      tool_name: "mcp__secondjudge__secondjudge_gate",
      tool_input: {},
      tool_response: { content: [{ type: "text", text: JSON.stringify(gate) }] },
    },
    env
  );
  let rows = readAudit(env).filter((record) => record.sessionID === "s-gate-result");
  assert.deepEqual(
    rows.slice(-2).map((record) => [record.type, record.kind, record.accepted, record.reason]),
    [
      ["judge_call", undefined, undefined, undefined],
      ["judge_result", "gate", true, "auto_accepted"],
    ]
  );

  runHook(
    "post-tool-use",
    {
      session_id: "s-gate-result",
      cwd: repoRoot,
      tool_name: "Edit",
      tool_input: { file_path: "x" },
      tool_response: { output: "ok" },
    },
    env
  );
  assert.equal(loadState("s-gate-result", env).judgedSinceDirty, false);

  runHook(
    "post-tool-use",
    {
      session_id: "s-gate-result",
      cwd: repoRoot,
      tool_name: "mcp__secondjudge__secondjudge_verify",
      tool_input: {},
      tool_response: {
        content: [
          {
            type: "text",
            text: "Logs:\n" + JSON.stringify({ verified: 6, contradicted: 0, unsupported: 0, needs_review: 4 }),
          },
        ],
      },
    },
    env
  );
  rows = readAudit(env).filter((record) => record.sessionID === "s-gate-result");
  assert.equal(rows.at(-1).type, "judge_result");
  assert.equal(rows.at(-1).accepted, false);
  assert.equal(rows.at(-1).reason, "missing_claim_results");

  runHook(
    "post-tool-use",
    {
      session_id: "s-gate-result",
      cwd: repoRoot,
      tool_name: "mcp__secondjudge__secondjudge_verify",
      tool_input: {},
      tool_response: {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tool: "secondjudge_verify",
              results: [{ claim: "x", verdict: "verified", action: "auto" }],
            }),
          },
        ],
      },
    },
    env
  );
  rows = readAudit(env).filter((record) => record.sessionID === "s-gate-result");
  assert.equal(rows.at(-1).type, "judge_result");
  assert.equal(rows.at(-1).accepted, true);
  assert.equal(rows.at(-1).reason, "all_claims_verified");
  assert.equal(loadState("s-gate-result", env).judgedSinceDirty, true);
});

test("UserPromptSubmit starts, keeps, and redirects the persisted objective", () => {
  const env = envFor("prompt");
  submit("s-prompt", "Implement the parser fix", env, "turn-1");
  let record = loadGuardRecord("s-prompt", env);
  assert.equal(record.guard.objective, "Implement the parser fix");
  assert.equal(record.lastPromptId, "turn-1");
  assert.equal(readAudit(env).filter((r) => r.type === "task_guard_started").length, 1);

  // A duplicate delivery of the same turn is ignored.
  submit("s-prompt", "Implement the parser fix", env, "turn-1");
  assert.equal(readAudit(env).filter((r) => r.type === "task_guard_started").length, 1);

  submit("s-prompt", "continue", env, "turn-2");
  record = loadGuardRecord("s-prompt", env);
  assert.equal(record.guard.objective, "Implement the parser fix");
  assert.equal(readAudit(env).filter((r) => r.type === "task_guard_redirect").length, 0);

  submit("s-prompt", "Now rewrite the storage layer instead", env, "turn-3");
  record = loadGuardRecord("s-prompt", env);
  assert.equal(record.guard.objective, "Now rewrite the storage layer instead");
  assert.equal(readAudit(env).filter((r) => r.type === "task_guard_redirect").length, 1);
  assert.equal(fs.existsSync(guardFile("s-prompt", env)), true);
});

test("PostToolUse delivers a local stall advisory and tracks continued loops", () => {
  const env = envFor("local", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-local", "Fix the missing module import", env);
  assert.equal(runHook("post-tool-use", failPayload("s-local"), env), null);
  assert.equal(runHook("post-tool-use", failPayload("s-local"), env), null);
  const third = runHook("post-tool-use", failPayload("s-local"), env);
  assert.ok(third);
  assert.equal(third.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(third.hookSpecificOutput.additionalContext, /\[Second Judge Task Guard\]/);
  assert.match(third.hookSpecificOutput.additionalContext, /identical failing attempts/);

  let rows = readAudit(env);
  const advisory = rows.find((r) => r.type === "task_guard_advisory" && r.source === "local");
  assert.ok(advisory);
  assert.equal(advisory.warningId, "s-local:w1");
  const delivered = rows.find((r) => r.type === "task_guard_warning_delivered");
  assert.ok(delivered);
  assert.equal(delivered.warningId, "s-local:w1");
  assert.equal(loadGuardRecord("s-local", env).guard.warnings[0].status, "delivered");

  // Two more identical failures close the delivered warning as a continued loop.
  assert.equal(runHook("post-tool-use", failPayload("s-local"), env), null);
  assert.equal(runHook("post-tool-use", failPayload("s-local"), env), null);
  rows = readAudit(env);
  const outcome = rows.find((r) => r.type === "task_guard_warning_outcome");
  assert.ok(outcome);
  assert.equal(outcome.warningId, "s-local:w1");
  assert.equal(outcome.status, "continued_loop");
  assert.equal(outcome.reason, "repeated_anomaly_after_warning");
  assert.equal(loadGuardRecord("s-local", env).guard.warnings.length, 0);

  // The local audit log is summarizable by the existing report script.
  const reported = spawnSync(process.execPath, [reportPath, "--file", auditFile(env), "--json"], { encoding: "utf8", env });
  assert.equal(reported.status, 0, reported.stderr);
  const summary = JSON.parse(reported.stdout);
  assert.equal(summary.schema, "secondjudge.task-guard-summary.v1");
  assert.equal(summary.warnings.detected >= 1, true);
  assert.equal(summary.warnings.delivered >= 1, true);
  assert.equal(summary.warnings.ignored >= 1, true);
});

test("Codex transcript exit statuses trigger a local stall warning", () => {
  const env = envFor("local-string", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-local-string", "Run the failing shell command three times", env);
  const command = "node -e \"console.error('tg-self-test'); process.exit(1)\"";
  const transcript = writeTranscript(
    "failed-shell",
    [1, 2, 3].map((attempt) => ({
      type: "event_msg",
      payload: {
        type: "item_completed",
        item: {
          type: "CommandExecution",
          id: "call-failed-" + attempt,
          status: "failed",
          aggregated_output: "tg-self-test\n",
          exit_code: 1,
        },
      },
    })),
  );
  const payload = (attempt) => ({
    session_id: "s-local-string",
    cwd: repoRoot,
    tool_name: "bash",
    tool_input: { command },
    tool_response: "tg-self-test\n",
    tool_use_id: "call-failed-" + attempt,
    transcript_path: transcript,
  });
  assert.equal(runHook("post-tool-use", payload(1), env), null);
  assert.equal(runHook("post-tool-use", payload(2), env), null);
  const third = runHook("post-tool-use", payload(3), env);
  assert.ok(third);
  assert.match(third.hookSpecificOutput.additionalContext, /\[Second Judge Task Guard\]/);
  assert.match(third.hookSpecificOutput.additionalContext, /3 identical failing attempts/);
  const summary = readAudit(env);
  assert.equal(summary.some((r) => r.type === "task_guard_advisory" && r.warningType === "repeated_failure"), true);
  assert.equal(summary.some((r) => r.type === "task_guard_warning_delivered" && r.source === "local"), true);
});

test("successful and unavailable transcripts fail open without false failures", () => {
  const successEnv = envFor("transcript-success", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-transcript-success", "Run the command", successEnv);
  const successTranscript = writeTranscript(
    "successful-shell",
    [1, 2, 3].map((attempt) => ({
      type: "event_msg",
      payload: {
        type: "item_completed",
        item: {
          type: "CommandExecution",
          id: "call-success-" + attempt,
          status: "completed",
          aggregated_output: "ok\n",
          exit_code: 0,
        },
      },
    })),
  );
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    runHook("post-tool-use", {
      session_id: "s-transcript-success",
      cwd: repoRoot,
      tool_name: "bash",
      tool_input: { command: "echo ok" },
      tool_response: "ok\n",
      tool_use_id: "call-success-" + attempt,
      transcript_path: successTranscript,
    }, successEnv);
  }
  assert.equal(loadGuardRecord("s-transcript-success", successEnv).guard.steps.every((step) => step.ok), true);
  assert.equal(readAudit(successEnv).some((r) => r.warningType === "repeated_failure"), false);

  for (const [name, transcript] of [
    ["missing", path.join(tmpRoot, "transcripts", "does-not-exist.jsonl")],
    ["malformed", writeTranscript("malformed", [{ type: "event_msg", payload: { text: "\"type\":\"item_completed\" \"item\":{\"id\":\"call-bad-1\"" } }])],
  ]) {
    const env = envFor("transcript-" + name, { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
    const sid = "s-transcript-" + name;
    submit(sid, "Run the command", env);
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      runHook("post-tool-use", {
        session_id: sid,
        cwd: repoRoot,
        tool_name: "bash",
        tool_input: { command: "echo ok" },
        tool_response: "ok\n",
        tool_use_id: "call-bad-" + attempt,
        transcript_path: transcript,
      }, env);
    }
    assert.equal(loadGuardRecord(sid, env).guard.steps.every((step) => step.ok), true);
    assert.equal(readAudit(env).some((r) => r.warningType === "repeated_failure"), false);
  }
});

test("exit-code phrases inside successful output are not treated as command failures", () => {
  const env = envFor("spoofed-output", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-spoofed-output", "Inspect the documentation", env);
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    runHook("post-tool-use", {
      session_id: "s-spoofed-output",
      cwd: repoRoot,
      tool_name: "bash",
      tool_input: { command: "git diff" },
      tool_response: "diff --git a/example.txt b/example.txt\n+Process exited with code 1\nOutput:\nexample\n",
      tool_use_id: "call-spoofed-" + attempt,
    }, env);
  }
  assert.equal(loadGuardRecord("s-spoofed-output", env).guard.steps.every((step) => step.ok), true);
  assert.equal(readAudit(env).some((r) => r.warningType === "repeated_failure"), false);
});

test("a corrective edit followed by a successful retry marks a delivered warning recovered", () => {
  const env = envFor("recover", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-recover", "Fix the failing command", env);
  for (let i = 0; i < 3; i += 1) runHook("post-tool-use", failPayload("s-recover"), env);
  assert.equal(readAudit(env).some((r) => r.type === "task_guard_warning_delivered"), true);

  runHook("post-tool-use", {
    session_id: "s-recover",
    cwd: repoRoot,
    tool_name: "Edit",
    tool_input: { path: "fix.js" },
    tool_response: { ok: true },
  }, env);
  assert.equal(runHook("post-tool-use", okPayload("s-recover", "node missing.js"), env), null);
  const outcome = readAudit(env).find((r) => r.type === "task_guard_warning_outcome");
  assert.ok(outcome);
  assert.equal(outcome.status, "recovered");
  assert.equal(outcome.reason, "changed_approach_then_relevant_success");
});

test("milestone drift checks use the persisted budget and mock transport", async () => {
  const env = envFor("drift", { SECONDJUDGE_TASK_GUARD_MAX_REQUESTS: "1" });
  submit("s-drift", "Keep the parser refactor within scope", env);
  const requests = [];
  const transport = async (request) => {
    requests.push(request);
    return { answers: { alignment: { choice: "refocus", confidence: 0.9 } }, usage: { input_tokens: 10, output_tokens: 4 } };
  };
  let fifth = null;
  for (let i = 1; i <= 12; i += 1) {
    const out = await runHookAsync("post-tool-use", okPayload("s-drift", "echo step-" + i), env, { taskGuardTransport: transport });
    if (i === 5) fifth = out;
  }
  assert.ok(fifth);
  assert.equal(fifth.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(fifth.hookSpecificOutput.additionalContext, /Refocus/);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].state.objective, "Keep the parser refactor within scope");
  assert.equal(requests[0].state.recent_steps.length, 5);

  const rows = readAudit(env);
  const drift = rows.filter((r) => r.type === "task_guard_drift");
  assert.equal(drift[0].action, "judged");
  assert.equal(drift[0].choice, "refocus");
  assert.equal(drift[0].budget.requests, 1);
  assert.equal(drift[0].budget.input_tokens, 10);
  assert.equal(drift[drift.length - 1].action, "budget_exhausted");
  assert.equal(drift[drift.length - 1].budget.requests, 1);
  const driftAdvisory = rows.find((r) => r.type === "task_guard_advisory" && r.source === "drift");
  assert.ok(driftAdvisory);
  assert.equal(driftAdvisory.warningId.startsWith("s-drift:"), true);

  const record = loadGuardRecord("s-drift", env);
  assert.equal(record.budget.requests, 1);
  assert.equal(record.budget.attempts, 1);
  assert.equal(record.guard.decisions >= 1, true);
});

test("drift failures stay advisory-free and do not fabricate judgment", async () => {
  const env = envFor("drift-fail", { SECONDJUDGE_TASK_GUARD_MAX_ATTEMPTS: "1" });
  submit("s-fail", "Investigate the failing build", env);
  const transport = async () => {
    throw new Error("network down");
  };
  let fifth = null;
  for (let i = 1; i <= 5; i += 1) {
    const out = await runHookAsync("post-tool-use", okPayload("s-fail", "echo step-" + i), env, { taskGuardTransport: transport });
    if (i === 5) fifth = out;
  }
  assert.equal(fifth, null);
  const rows = readAudit(env);
  assert.equal(rows.some((r) => r.type === "task_guard_advisory" && r.source === "drift"), false);
  const drift = rows.find((r) => r.type === "task_guard_drift");
  assert.ok(drift);
  assert.equal(drift.action, "unavailable");
  assert.match(drift.error, /network down/);
});

test("Task Guard disable switches keep the completion gate working", async () => {
  const offEnv = envFor("guard-off", { SECONDJUDGE_TASK_GUARD: "0" });
  const root = makeProject("guard-off");
  submit("s-off", "Do the task", offEnv);
  for (let i = 0; i < 3; i += 1) assert.equal(runHook("post-tool-use", failPayload("s-off"), offEnv), null);
  assert.equal(fs.existsSync(guardFile("s-off", offEnv)), false);
  assert.equal(readAudit(offEnv).some((r) => String(r.type || "").startsWith("task_guard_")), false);
  runHook("post-tool-use", { session_id: "s-off", cwd: root, tool_name: "Edit", tool_input: { path: "x" } }, offEnv);
  assert.equal(loadState("s-off", offEnv).dirty, true);

  const localOnly = envFor("drift-off", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-local-only", "Stay local", localOnly);
  let called = 0;
  const transport = async () => {
    called += 1;
    return { answers: { alignment: { choice: "refocus", confidence: 0.9 } } };
  };
  for (let i = 1; i <= 5; i += 1) {
    await runHookAsync("post-tool-use", okPayload("s-local-only", "echo step-" + i), localOnly, { taskGuardTransport: transport });
  }
  assert.equal(called, 0);
  assert.equal(readAudit(localOnly).some((r) => r.type === "task_guard_drift"), false);
  assert.equal(loadGuardRecord("s-local-only", localOnly).guard.totalSteps, 5);
});

test("Stop closes open Task Guard warnings and keeps the completion reminder", () => {
  const env = envFor("stop-guard", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  submit("s-stop", "Fix the failing command", env);
  for (let i = 0; i < 3; i += 1) runHook("post-tool-use", failPayload("s-stop"), env);
  assert.equal(loadGuardRecord("s-stop", env).guard.warnings.length, 1);
  runHook("post-tool-use", {
    session_id: "s-stop",
    cwd: repoRoot,
    tool_name: "Edit",
    tool_input: { path: "fix.js" },
    tool_response: { ok: true },
  }, env);
  const stopped = runHook("stop", { session_id: "s-stop", cwd: repoRoot, stop_hook_active: false }, env);
  assert.ok(stopped);
  assert.match(stopped.systemMessage, /\[Second Judge\]/);
  assert.match(stopped.systemMessage, /secondjudge_gate/);
  const outcome = readAudit(env).find((r) => r.type === "task_guard_warning_outcome");
  assert.ok(outcome);
  assert.equal(outcome.status, "inconclusive");
  assert.equal(outcome.reason, "session_idle");
  const record = loadGuardRecord("s-stop", env);
  assert.equal(record.guard.warnings.length, 0);
  const stopRow = readAudit(env).at(-1);
  assert.equal(stopRow.type, "stop");
  assert.equal(stopRow.guardWarnings.open, 0);
});

test("hook CLI persists Task Guard state across separate processes", () => {
  const env = envFor("cli-guard", { SECONDJUDGE_TASK_GUARD_DRIFT: "0" });
  const invoke = (mode, payload) => spawnSync(process.execPath, [gatePath, mode], {
    input: JSON.stringify(payload),
    encoding: "utf8",
    env,
  });
  const prompt = invoke("user-prompt-submit", { session_id: "s-cli-guard", cwd: repoRoot, prompt: "Fix the CLI task", turn_id: "t1" });
  assert.equal(prompt.status, 0);
  assert.equal(prompt.stderr, "");
  let output = "";
  for (let i = 0; i < 3; i += 1) {
    const result = invoke("post-tool-use", failPayload("s-cli-guard"));
    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
    output = result.stdout;
  }
  const parsed = JSON.parse(output);
  assert.equal(parsed.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(parsed.hookSpecificOutput.additionalContext, /\[Second Judge Task Guard\]/);
  const record = loadGuardRecord("s-cli-guard", env);
  assert.equal(record.guard.objective, "Fix the CLI task");
  assert.equal(record.guard.totalSteps, 3);
  const rows = readAudit(env);
  assert.equal(rows.some((r) => r.type === "task_guard_warning_delivered"), true);
});
