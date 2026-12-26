import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { launchShadowEvaluation, runHook, shadowEnabled } from "../plugins/secondjudge/scripts/gate.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "sj-shadow-hooks-"));
process.env.USERPROFILE = tmpHome;
process.env.HOME = tmpHome;
delete process.env.OPENROUTER_API_KEY;
delete process.env.SECONDJUDGE_COMPLETION_SHADOW;
delete process.env.SECONDJUDGE_COMPLETION_CLI;
const require = createRequire(import.meta.url);
const plugin = require("../examples/opencode-gate/secondjudge-gate.js");
const ACCEPTED_GATE = JSON.stringify({ tool: "secondjudge_gate", action: "auto", review: { status: "ok" }, verification: { summary: { invalid_response: 0 } } });
const ACCEPTED_VERIFY = JSON.stringify({ tool: "secondjudge_verify", results: [{ claim: "x", verdict: "verified", action: "auto" }] });

const fakeCli = path.join(tmpHome, "fake-shadow-cli.mjs");
fs.writeFileSync(fakeCli, "import { appendFileSync } from 'node:fs';\nappendFileSync(process.env.SJ_FAKE_OUT, JSON.stringify(process.argv.slice(2)) + '\\n');\n", "utf8");

async function waitFor(predicate, label) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  assert.fail("timed out waiting for " + label);
}

function makeRepo(name) {
  const root = path.join(tmpHome, "projects", name);
  fs.mkdirSync(path.join(root, "backlog", "tasks"), { recursive: true });
  fs.writeFileSync(path.join(root, "backlog", "config.yml"), "project_name: demo\nstatuses: [To Do, Done]\n", "utf8");
  return root;
}

function readInvocations(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

function codexPayload(root, sid, tool, response) {
  return { session_id: sid, cwd: root, tool_name: "mcp__secondjudge__secondjudge_gate".replace("gate", tool), tool_input: {}, tool_response: response };
}

test("Codex hook launches detached shadow only after an opted-in gate result and never changes the hook result", async () => {
  const root = makeRepo("codex-shadow");
  assert.equal(shadowEnabled({ SECONDJUDGE_COMPLETION_SHADOW: "1" }), true);
  assert.equal(shadowEnabled({ SECONDJUDGE_COMPLETION_SHADOW: "off" }), false);
  const gateHome = path.join(tmpHome, "codex-home-off");
  const disabledEnv = { ...process.env, SECONDJUDGE_GATE_HOME: gateHome, SECONDJUDGE_COMPLETION_CLI: fakeCli, SJ_FAKE_OUT: path.join(tmpHome, "codex-off.jsonl") };
  delete disabledEnv.SECONDJUDGE_COMPLETION_SHADOW;
  runHook("post-tool-use", codexPayload(root, "s-off", "gate", ACCEPTED_GATE), disabledEnv);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(readInvocations(disabledEnv.SJ_FAKE_OUT).length, 0, "no shadow launch without explicit opt-in");

  const enabledHome = path.join(tmpHome, "codex-home-on");
  const enabledEnv = { ...disabledEnv, SECONDJUDGE_GATE_HOME: enabledHome, SECONDJUDGE_COMPLETION_SHADOW: "1", SJ_FAKE_OUT: path.join(tmpHome, "codex-on.jsonl") };
  const verifyResult = runHook("post-tool-use", codexPayload(root, "s-verify", "verify", ACCEPTED_VERIFY), enabledEnv);
  assert.equal(verifyResult, null);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(readInvocations(enabledEnv.SJ_FAKE_OUT).length, 0, "verify is not a gate result");

  runHook("post-tool-use", codexPayload(root, "s-decide", "decide", "{}"), enabledEnv);
  runHook("post-tool-use", codexPayload(root, "s-read", "read", "ok"), enabledEnv);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(readInvocations(enabledEnv.SJ_FAKE_OUT).length, 0, "decide and ordinary tools are not gate results");

  const result = runHook("post-tool-use", codexPayload(root, "s-on", "gate", ACCEPTED_GATE), enabledEnv);
  assert.equal(result, null, "hook outcome is unchanged while shadow runs");
  await waitFor(() => readInvocations(enabledEnv.SJ_FAKE_OUT).length === 1, "codex shadow launch");
  const args = readInvocations(enabledEnv.SJ_FAKE_OUT)[0];
  assert.deepEqual(args.slice(0, 5), ["completion", "shadow", root, "--audit", path.join(enabledHome, "secondjudge-audit.jsonl")]);
  assert.ok(args.includes("--client") && args.includes("codex"));
  assert.ok(args.includes("--session") && args.includes("s-on"));
  assert.ok(args.includes("--strict-accepted") && args.includes("true"));
  assert.equal(readInvocations(enabledEnv.SJ_FAKE_OUT).length, 1);

  runHook("post-tool-use", codexPayload(root, "s-hold", "gate", JSON.stringify({ tool: "secondjudge_gate", action: "block", review: { status: "ok" } })), enabledEnv);
  await waitFor(() => readInvocations(enabledEnv.SJ_FAKE_OUT).length === 2, "codex hold shadow launch");
  const holdArgs = readInvocations(enabledEnv.SJ_FAKE_OUT)[1];
  assert.equal(holdArgs[holdArgs.indexOf("--strict-accepted") + 1], "false", "strict hold is passed to the shadow comparison");
});

test("Codex shadow launcher fails closed without throwing when the CLI is missing", () => {
  const env = { ...process.env, SECONDJUDGE_GATE_HOME: path.join(tmpHome, "missing-cli-home"), SECONDJUDGE_COMPLETION_SHADOW: "1", SECONDJUDGE_COMPLETION_CLI: path.join(tmpHome, "does-not-exist.mjs") };
  assert.equal(launchShadowEvaluation({ cwd: makeRepo("codex-missing"), sessionID: "s-missing", accepted: true, kind: "gate", env }), false);
});

test("OpenCode hook launches detached shadow only after an opted-in gate result and leaves verify and disabled runs untouched", async () => {
  const root = makeRepo("opencode-shadow");
  const hooks = await plugin.server({ directory: root });
  const offOut = path.join(tmpHome, "opencode-off.jsonl");
  delete process.env.SECONDJUDGE_COMPLETION_SHADOW;
  process.env.SECONDJUDGE_COMPLETION_CLI = fakeCli;
  process.env.SJ_FAKE_OUT = offOut;
  await hooks["tool.execute.after"]({ tool: "secondjudge_gate", sessionID: "o-off" }, { args: { workdir: root }, output: ACCEPTED_GATE });
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(readInvocations(offOut).length, 0, "no shadow launch without explicit opt-in");

  const onOut = path.join(tmpHome, "opencode-on.jsonl");
  process.env.SECONDJUDGE_COMPLETION_SHADOW = "1";
  process.env.SJ_FAKE_OUT = onOut;
  await hooks["tool.execute.after"]({ tool: "secondjudge_verify", sessionID: "o-verify" }, { args: { workdir: root }, output: ACCEPTED_VERIFY });
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(readInvocations(onOut).length, 0, "verify is not a gate result");

  await hooks["tool.execute.after"]({ tool: "secondjudge_read", sessionID: "o-read" }, { args: { workdir: root }, output: "ok" });
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(readInvocations(onOut).length, 0, "ordinary tools are not gate results");

  await hooks["tool.execute.after"]({ tool: "secondjudge_gate", sessionID: "o-on" }, { args: { workdir: root }, output: ACCEPTED_GATE });
  await waitFor(() => readInvocations(onOut).length === 1, "opencode shadow launch");
  const args = readInvocations(onOut)[0];
  const audit = path.join(tmpHome, ".config", "opencode", "secondjudge-audit.jsonl");
  assert.deepEqual(args.slice(0, 5), ["completion", "shadow", root, "--audit", audit]);
  assert.ok(args.includes("--client") && args.includes("opencode"));
  assert.ok(args.includes("--session") && args.includes("o-on"));
  assert.ok(args.includes("--strict-accepted") && args.includes("true"));

  await hooks["tool.execute.after"]({ tool: "secondjudge_gate", sessionID: "o-hold" }, { args: { workdir: root }, output: JSON.stringify({ tool: "secondjudge_gate", action: "block", review: { status: "ok" } }) });
  await waitFor(() => readInvocations(onOut).length === 2, "opencode hold shadow launch");
  const holdArgs = readInvocations(onOut)[1];
  assert.equal(holdArgs[holdArgs.indexOf("--strict-accepted") + 1], "false");
  delete process.env.SECONDJUDGE_COMPLETION_SHADOW;
});
