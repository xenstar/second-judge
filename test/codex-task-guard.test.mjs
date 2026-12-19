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

test("Codex Task Guard helper copies stay byte-identical to the OpenCode sources", () => {
  for (const file of ["task-guard.js", "task-guard-decision.js"]) {
    const codex = fs.readFileSync(path.join(pluginRoot, "scripts", file));
    const openCode = fs.readFileSync(path.join(repoRoot, "examples", "opencode-gate", file));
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
  assert.equal(toolResponseText("plain"), "plain");
  assert.equal(toolResponseText({ output: "out", metadata: { exit_code: 0 } }), "out");
  assert.equal(toolResponseText({ output: { output: "nested" } }), "nested");
  assert.equal(toolResponseText({ content: [{ text: "a" }, { text: "b" }] }), "a\nb");
  assert.equal(isFollowUpPrompt("continue"), true);
  assert.equal(isFollowUpPrompt("now refactor the parser"), false);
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
