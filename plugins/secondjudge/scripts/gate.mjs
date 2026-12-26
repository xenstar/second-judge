#!/usr/bin/env node
// Second Judge completion gate for Codex hooks.
//
// This is the Codex counterpart of examples/opencode-gate/secondjudge-gate.js:
// PreToolUse denies Backlog.md Done transitions without an accepted gate
// receipt, PostToolUse tracks edits and secondjudge_* calls per session and
// injects the Definition of Done gate item after `backlog init`,
// UserPromptSubmit reminds the agent when edits are unjudged, and Stop shows
// an advisory reminder by default (or blocks with SECONDJUDGE_GATE_STRICT=1).
//
// Hooks fail open: unexpected errors leave stdout empty and exit 0 so Codex's
// own flow continues. Only an explicit missing-receipt Done edit is denied.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const TaskGuard = (() => {
  try {
    return require("./task-guard.js");
  } catch {
    return null;
  }
})();
const TaskGuardDecision = (() => {
  try {
    return require("./task-guard-decision.js");
  } catch {
    return null;
  }
})();

export const DOD_ITEM =
  "secondjudge_gate returned auto accept on the final diff, test output, and claims; receipt recorded in notes.";
export const RECEIPT_RE =
  /(?:\bSecond Judge:\s*✅\s*(?:Accepted|Checked and approved|Passed)\b[^\r\n]*\bsecondjudge_gate\b|\bSecondJudge:\s*secondjudge_gate\b[^\r\n]*\|\s*(?:✅\s*)?accepted\b)/i;
export const OPERATOR_OVERRIDE_RE =
  /\b(?:Operator\s+override:\s*(?:(?:the\s+)?(?:user|owner|operator)\s+)?(?:explicitly\s+)?authori[sz]ed\s+completion|Operator\s+(?:explicitly\s+)?authori[sz]ed\s+completion)\b/i;
export const REMINDER =
  "[Second Judge] Files or commands changed since the last secondjudge_* call. Before your final answer run secondjudge_gate (patch) or secondjudge_verify (claims), and end with a short plain-language receipt, e.g.: " +
  "🧑‍⚖️ Second Judge: ✅ Checked and approved — no action needed. (secondjudge_gate; 4/4 statements confirmed)";

export const SHELL_TOOL_RE = /^(?:Bash|Shell|exec_command|exec|local_shell|powershell)$/i;
export const MUTATING_TOOL_RE = /^(?:Edit|Write|Patch|MultiEdit|NotebookEdit|apply_patch)$/i;
export const MUTATING_BASH_RE =
  /(Set-Content|Add-Content|Out-File|New-Item\s+-ItemType\s+File|Remove-Item|Move-Item|Copy-Item|(^|[^0-9])>{1,2}\s*[^&]|sed\s+-i|git\s+(commit|merge|rebase|reset|checkout|switch|cherry-pick)|npm\s+(install|i|run\s+build)|pnpm\s+(install|add|run\s+build)|yarn\s+(install|add)|apply_patch|backlog\s+task\s+(create|edit))/i;
// Only tools that actually adjudicate the work clear the unjudged flag.
// Utility primitives (find, classify, rerank, extract, probability, audit,
// compare, decide, screen, trajectory) may count as Second Judge usage but
// must not make an edited worktree look judged.
export const ADJUDICATIVE_TOOL_RE = /(?:^|[._:\/-])(?:secondjudge[_-])?(?:gate|verify|review)$/i;
// Codex's tool event names concatenate the MCP namespace and tool name, e.g.
// "mcp__secondjudge" + "secondjudge_gate" => "mcp__secondjudgesecondjudge_gate".
const MCP_SERVER_PREFIX_RE = /^mcp__second[-_]?judge(?:__)?/i;

const AUDIT_MAX_BYTES = 5 * 1024 * 1024;
const TRANSCRIPT_TAIL_BYTES = 4 * 1024 * 1024;
const CODEX_EXIT_HEADER_RE =
  /^(?:Chunk ID:[^\r\n]*\r?\n)?(?:Wall time:[^\r\n]*\r?\n)?Process exited with code\s+(-?\d+)\r?\n(?:Original token count:[^\r\n]*\r?\n)?Output:\r?\n/;

export function gateHome(env = process.env) {
  const custom = typeof env.SECONDJUDGE_GATE_HOME === "string" ? env.SECONDJUDGE_GATE_HOME.trim() : "";
  return custom ? path.resolve(custom) : path.join(os.homedir(), ".codex");
}

export function auditFile(env = process.env) {
  return path.join(gateHome(env), "secondjudge-audit.jsonl");
}

function sessionKey(sessionId) {
  return String(sessionId || "default").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120) || "default";
}

export function sessionFile(sessionId, env = process.env) {
  return path.join(gateHome(env), "secondjudge-gate", "sessions", sessionKey(sessionId) + ".json");
}

export function guardFile(sessionId, env = process.env) {
  return path.join(gateHome(env), "secondjudge-gate", "task-guard", sessionKey(sessionId) + ".json");
}

export function audit(record, env = process.env) {
  try {
    const file = auditFile(env);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    try {
      if (fs.statSync(file).size >= AUDIT_MAX_BYTES) {
        const backup = file + ".1";
        try {
          fs.unlinkSync(backup);
        } catch {}
        fs.renameSync(file, backup);
      }
    } catch {}
    fs.appendFileSync(file, JSON.stringify({ ts: new Date().toISOString(), ...record }) + "\n", "utf8");
  } catch {}
}

export function shadowEnabled(env = process.env) {
  return ["1", "true", "on", "yes"].includes(String(env.SECONDJUDGE_COMPLETION_SHADOW ?? "").trim().toLowerCase());
}

function shadowCliPath(env = process.env) {
  const configured = typeof env.SECONDJUDGE_COMPLETION_CLI === "string" ? env.SECONDJUDGE_COMPLETION_CLI.trim() : "";
  if (configured) return path.resolve(configured);
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../dist/index.js");
}

/**
 * Best-effort detached shadow evaluation. Never throws, never returns a
 * gate decision, and never delays the blocking hook.
 */
export function launchShadowEvaluation(input = {}) {
  try {
    const env = input.env ?? process.env;
    if (input.kind !== "gate" || !shadowEnabled(env)) return false;
    if (typeof input.cwd !== "string" || !input.cwd.trim()) return false;
    const cli = shadowCliPath(env);
    if (!fs.existsSync(cli)) return false;
    const spawnFn = input.spawn ?? spawn;
    const args = [
      cli,
      "completion",
      "shadow",
      input.cwd,
      "--audit",
      auditFile(env),
      "--client",
      "codex",
      "--session",
      String(input.sessionID || "default"),
      "--strict-accepted",
      input.accepted === true ? "true" : "false",
    ];
    const child = spawnFn(process.execPath, args, {
      cwd: fs.existsSync(input.cwd) ? input.cwd : undefined,
      detached: true,
      stdio: "ignore",
      windowsHide: true,
      env,
    });
    if (child && typeof child.unref === "function") child.unref();
    return true;
  } catch {
    return false;
  }
}

export function readAudit(env = process.env) {
  try {
    return fs
      .readFileSync(auditFile(env), "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

function emptyState() {
  return { dirty: false, judgedSinceDirty: false, judgeCalls: 0, dirtyEvents: 0 };
}

function envOff(value) {
  return ["0", "false", "off", "no"].includes(String(value ?? "").trim().toLowerCase());
}

export function taskGuardEnabled(env = process.env) {
  return !envOff(env.SECONDJUDGE_TASK_GUARD);
}

export function taskGuardDriftEnabled(env = process.env) {
  return taskGuardEnabled(env) && !envOff(env.SECONDJUDGE_TASK_GUARD_DRIFT);
}

function newGuardRecord() {
  return { guard: TaskGuard.createTaskGuard({ objective: "" }), budget: null, lastPromptText: "", lastPromptId: "" };
}

export function loadGuardRecord(sessionId, env = process.env) {
  if (!TaskGuard) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(guardFile(sessionId, env), "utf8"));
    if (!raw || typeof raw !== "object") return null;
    const saved = raw.guard && typeof raw.guard === "object" ? raw.guard : {};
    const base = TaskGuard.createTaskGuard({ objective: "" });
    const guard = {
      ...base,
      ...saved,
      objective: TaskGuard.cleanText(saved.objective || "", 800),
      constraints: Array.isArray(saved.constraints) ? saved.constraints : base.constraints,
      criteria: Array.isArray(saved.criteria) ? saved.criteria : base.criteria,
      steps: Array.isArray(saved.steps) ? saved.steps : base.steps,
      seen: Array.isArray(saved.seen) ? saved.seen : base.seen,
      advisories: Array.isArray(saved.advisories) ? saved.advisories : base.advisories,
      warnings: Array.isArray(saved.warnings) ? saved.warnings : base.warnings,
      warningHistory: Array.isArray(saved.warningHistory) ? saved.warningHistory : base.warningHistory,
      warningOutbox: Array.isArray(saved.warningOutbox) ? saved.warningOutbox : base.warningOutbox,
    };
    return {
      guard,
      budget: raw.budget && typeof raw.budget === "object" ? raw.budget : null,
      lastPromptText: typeof raw.lastPromptText === "string" ? raw.lastPromptText : "",
      lastPromptId: typeof raw.lastPromptId === "string" ? raw.lastPromptId : "",
    };
  } catch {
    return null;
  }
}

export function saveGuardRecord(sessionId, record, env = process.env) {
  const file = guardFile(sessionId, env);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(record), "utf8");
}

function guardBudget(env) {
  if (!TaskGuardDecision) return null;
  return TaskGuardDecision.createBudget({
    maxRequests: env.SECONDJUDGE_TASK_GUARD_MAX_REQUESTS,
    maxTokens: env.SECONDJUDGE_TASK_GUARD_MAX_TOKENS,
    maxLatencyMs: env.SECONDJUDGE_TASK_GUARD_MAX_LATENCY_MS,
    maxAttempts: env.SECONDJUDGE_TASK_GUARD_MAX_ATTEMPTS,
  });
}

function guardWarningId(sid, id) {
  return (sid || "default") + ":" + id;
}

function flushGuardWarningEvents(sid, guard, env) {
  if (!guard || !TaskGuard) return;
  for (const ev of TaskGuard.drainWarningEvents(guard)) {
    const warningId = guardWarningId(sid, ev.id);
    if (ev.kind === "delivered") {
      audit({ type: "task_guard_warning_delivered", sessionID: sid, warningId, warningType: ev.warningType, source: ev.source }, env);
    } else if (ev.kind === "outcome") {
      audit({
        type: "task_guard_warning_outcome",
        sessionID: sid,
        warningId,
        warningType: ev.warningType,
        source: ev.source,
        status: ev.status,
        reason: ev.reason || null,
        windowSteps: ev.windowSteps,
        changedApproach: !!ev.changedApproach,
      }, env);
    }
  }
}

function auditGuardAdvisory(sid, advisory, source, detected, env) {
  audit({
    type: "task_guard_advisory",
    sessionID: sid,
    source,
    text: advisory.slice(0, 240),
    ...(detected ? { warningId: guardWarningId(sid, detected.id), warningType: detected.type } : {}),
    ...(detected && detected.recurrentOf ? { recurrentOf: guardWarningId(sid, detected.recurrentOf) } : {}),
  }, env);
}

function postToolContext(text) {
  return {
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: text,
    },
  };
}

export function isFollowUpPrompt(text) {
  const clean = String(text || "").trim().toLowerCase();
  if (!clean) return true;
  if (clean.length <= 24 && /^(continue|go ahead|go on|proceed|ok|okay|yes|yep|thanks|thank you|done|next|do it)[.!?\s]*$/.test(clean)) return true;
  return false;
}

function exitCodeNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

function textToolResponseState(text) {
  if (typeof text !== "string" || !text.trim()) return undefined;
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed !== text) return toolResponseFailureState(parsed);
    } catch {
      // Not JSON; check for a Codex wrapper header below.
    }
  }
  const match = text.match(CODEX_EXIT_HEADER_RE);
  if (!match) return undefined;
  return Number(match[1]) !== 0;
}

function toolResponseFailureState(response, depth = 0) {
  if (depth > 4) return undefined;
  if (typeof response === "string") return textToolResponseState(response);
  if (Array.isArray(response)) {
    let sawSuccess = false;
    for (const item of response) {
      const state = toolResponseFailureState(item, depth + 1);
      if (state === true) return true;
      if (state === false) sawSuccess = true;
    }
    return sawSuccess ? false : undefined;
  }
  if (!response || typeof response !== "object") return undefined;
  if (response.ok === false || response.isError === true || response.success === false) return true;
  if (["error", "failed", "failure"].includes(String(response.status || "").toLowerCase())) return true;
  if (typeof response.error === "string" && response.error.trim()) return true;
  if (response.error && typeof response.error === "object") return true;
  let sawSuccess =
    response.ok === true ||
    response.isError === false ||
    response.success === true ||
    ["completed", "ok", "passed", "success"].includes(String(response.status || "").toLowerCase());
  for (const key of ["exit", "exitCode", "exit_code", "returncode", "return_code"]) {
    const code = exitCodeNumber(response[key]);
    if (code !== null) {
      if (code !== 0) return true;
      sawSuccess = true;
    }
  }
  for (const key of ["output", "stdout", "stderr", "text", "aggregated_output", "result", "details", "data", "metadata", "meta", "error", "content"]) {
    if (!(key in response)) continue;
    const state = toolResponseFailureState(response[key], depth + 1);
    if (state === true) return true;
    if (state === false) sawSuccess = true;
  }
  return sawSuccess ? false : undefined;
}

export function toolResponseFailed(response) {
  return toolResponseFailureState(response) === true;
}

function commandExecutionFailureState(item) {
  if (!item || typeof item !== "object" || item.type !== "CommandExecution") return undefined;
  const code = exitCodeNumber(item.exit_code ?? item.exitCode);
  if (code !== null) return code !== 0;
  const status = String(item.status || "").toLowerCase();
  if (["error", "failed", "failure", "timed_out", "timeout"].includes(status)) return true;
  if (["completed", "ok", "passed", "success"].includes(status)) return false;
  return undefined;
}

function readTranscriptTail(file, maxBytes = TRANSCRIPT_TAIL_BYTES) {
  let fd;
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.size <= 0) return "";
    const start = Math.max(0, stat.size - maxBytes);
    const length = stat.size - start;
    const buffer = Buffer.allocUnsafe(length);
    fd = fs.openSync(file, "r");
    let read = 0;
    while (read < length) {
      const count = fs.readSync(fd, buffer, read, length - read, start + read);
      if (count <= 0) break;
      read += count;
    }
    let text = buffer.subarray(0, read).toString("utf8");
    if (start > 0) {
      const newline = text.indexOf("\n");
      text = newline >= 0 ? text.slice(newline + 1) : "";
    }
    return text;
  } catch {
    return "";
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch {}
    }
  }
}

function transcriptToolResponseFailureState(payload = {}) {
  const file = typeof payload.transcript_path === "string" ? payload.transcript_path : "";
  const toolUseId = typeof payload.tool_use_id === "string" ? payload.tool_use_id : "";
  if (!file || !toolUseId) return undefined;
  const lines = readTranscriptTail(file).split(/\r?\n/);
  let fallback;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    if (!line || !line.includes(toolUseId)) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (
      entry.type === "event_msg" &&
      entry.payload &&
      entry.payload.type === "item_completed" &&
      entry.payload.item &&
      entry.payload.item.id === toolUseId
    ) {
      const state = commandExecutionFailureState(entry.payload.item);
      if (state !== undefined) return state;
    }
    if (
      fallback === undefined &&
      entry.type === "response_item" &&
      entry.payload &&
      entry.payload.type === "function_call_output" &&
      entry.payload.call_id === toolUseId
    ) {
      const state = toolResponseFailureState(entry.payload.output);
      if (state !== undefined) fallback = state;
    }
  }
  return fallback;
}

export function toolResponseText(response) {
  if (typeof response === "string") return response;
  if (!response || typeof response !== "object") return undefined;
  for (const key of ["output", "stdout", "stderr", "text", "aggregated_output", "error"]) {
    if (typeof response[key] === "string") return response[key];
  }
  if (response.output && typeof response.output === "object") {
    for (const key of ["output", "stdout", "stderr", "text", "aggregated_output"]) {
      if (typeof response.output[key] === "string") return response.output[key];
    }
  }
  if (Array.isArray(response.content)) {
    const text = response.content.map((part) => (part && typeof part.text === "string" ? part.text : "")).filter(Boolean).join("\n");
    if (text) return text;
  }
  return undefined;
}

const JUDGE_PAYLOAD_SKIP_KEYS =
  /^(?:args|input|inputs|code|script|command|prompt|messages|system|source|toolcalls|tool_calls)$/i;
const MAX_JUDGE_PAYLOAD_TEXT = 500000;

function isVerifySummaryPayload(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.tool) return false;
  return ["verified", "contradicted", "unsupported", "needs_review"].some((key) => typeof value[key] === "number");
}

function isJudgePayload(value, expectedKind) {
  if (!value || typeof value !== "object") return false;
  if (value.tool === "secondjudge_gate" || value.tool === "secondjudge_verify") return true;
  if (expectedKind === "verify" && (Array.isArray(value.results) || isVerifySummaryPayload(value))) return true;
  return false;
}

function parseEmbeddedJudgePayload(text, expectedKind, scan) {
  const hasJudgeMarker = text.includes("secondjudge_");
  if (!hasJudgeMarker && !expectedKind) return null;
  let checked = 0;
  for (const open of ["{", "["]) {
    let pos = text.indexOf(open);
    while (pos !== -1 && checked < 64) {
      const stack = [open === "{" ? "}" : "]"];
      let inString = false;
      let escaped = false;
      let end = -1;
      for (let index = pos + 1; index < text.length; index += 1) {
        const char = text[index];
        if (inString) {
          if (escaped) escaped = false;
          else if (char === "\\") escaped = true;
          else if (char === '"') inString = false;
          continue;
        }
        if (char === '"') {
          inString = true;
          continue;
        }
        if (char === "{" || char === "[") stack.push(char === "{" ? "}" : "]");
        else if (char === "}" || char === "]") {
          if (stack.pop() !== char) break;
          if (stack.length === 0) {
            end = index + 1;
            break;
          }
        }
      }
      if (end > pos) {
        const fragment = text.slice(pos, end);
        checked += 1;
        try {
          const found = inspectJudgeCandidate(JSON.parse(fragment), expectedKind, scan, 0);
          if (found) return found;
        } catch {
          scan.malformed = true;
        }
        pos = text.indexOf(open, end);
      } else {
        if (hasJudgeMarker || text.slice(pos).includes("secondjudge_")) scan.malformed = true;
        break;
      }
    }
  }
  return null;
}

function inspectJudgeCandidate(value, expectedKind, scan, depth = 0) {
  if (value == null || depth > 8) return null;
  scan.nodes += 1;
  if (scan.nodes > 2000) {
    scan.malformed = true;
    return null;
  }
  if (Array.isArray(value)) {
    for (const part of value.slice(0, 128)) {
      const item = part && part.type === "text" && typeof part.text === "string" ? part.text : part;
      const found = inspectJudgeCandidate(item, expectedKind, scan, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof value === "object") {
    if (isJudgePayload(value, expectedKind)) return value;
    if (scan.seen.has(value)) return null;
    scan.seen.add(value);
    for (const key of Object.keys(value)) {
      if (JUDGE_PAYLOAD_SKIP_KEYS.test(key)) continue;
      const child = value[key];
      if (typeof child !== "string" && !Array.isArray(child) && (!child || typeof child !== "object")) continue;
      const found = inspectJudgeCandidate(child, expectedKind, scan, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof value !== "string") return null;
  scan.sawText = true;
  let text = value;
  if (text.length > MAX_JUDGE_PAYLOAD_TEXT) {
    text = text.slice(0, MAX_JUDGE_PAYLOAD_TEXT);
    scan.truncated = true;
  }
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  if (!trimmed) return null;
  try {
    const found = inspectJudgeCandidate(JSON.parse(trimmed), expectedKind, scan, depth + 1);
    if (found) return found;
  } catch {}
  if (trimmed.includes("\n") && trimmed.length < 200000) {
    for (const line of trimmed.split(/\r?\n/).slice(0, 400)) {
      const item = line.trim();
      if (!/^[\[{]/.test(item)) continue;
      try {
        const found = inspectJudgeCandidate(JSON.parse(item), expectedKind, scan, depth + 1);
        if (found) return found;
      } catch {
        scan.malformed = true;
      }
    }
  }
  return parseEmbeddedJudgePayload(text, expectedKind, scan);
}

function inspectJudgeResponse(response, expectedKind) {
  const scan = { nodes: 0, sawText: false, malformed: false, truncated: false, seen: new WeakSet() };
  const sawOutput =
    (typeof response === "string" && !!response.trim()) ||
    (Array.isArray(response) && response.length > 0) ||
    (response && typeof response === "object" && Object.keys(response).length > 0);
  const payload = inspectJudgeCandidate(response, expectedKind, scan, 0);
  let diagnostic = null;
  if (!payload) {
    if (!sawOutput) diagnostic = "missing_result_output";
    else if (scan.truncated) diagnostic = "truncated_result_output";
    else if (scan.malformed) diagnostic = "malformed_result_payload";
    else if (!scan.sawText) diagnostic = "unrecognized_result_shape";
    else diagnostic = "no_embedded_judge_payload";
  }
  return { payload, diagnostic };
}

export function judgeAcceptance(kind, response) {
  const inspected = inspectJudgeResponse(response, kind);
  const payload = inspected.payload;
  const failedResponse = toolResponseFailed(response);
  if (!payload) {
    return {
      accepted: false,
      reason: failedResponse ? "error_result" : "missing_or_malformed_result",
      diagnostic: failedResponse ? "failed_tool_response" : inspected.diagnostic,
    };
  }
  if (kind === "gate") {
    if (payload.tool !== "secondjudge_gate") return { accepted: false, reason: "wrong_tool_result" };
    if (payload.error || failedResponse) return { accepted: false, reason: "error_result" };
    if (payload.action !== "auto") return { accepted: false, reason: "gate_" + String(payload.action || "incomplete") };
    if (payload.review && payload.review.status === "invalid_response") {
      return { accepted: false, reason: "invalid_review" };
    }
    if (payload.verification && payload.verification.summary && payload.verification.summary.invalid_response > 0) {
      return { accepted: false, reason: "invalid_claim_result" };
    }
    return { accepted: true, reason: "auto_accepted" };
  }
  if (kind === "verify") {
    if (payload.tool && payload.tool !== "secondjudge_verify") return { accepted: false, reason: "wrong_tool_result" };
    if (payload.error || failedResponse) return { accepted: false, reason: "error_result" };
    if (!Array.isArray(payload.results) || payload.results.length === 0) {
      return { accepted: false, reason: "missing_claim_results" };
    }
    const allAccepted = payload.results.every(
      (result) => result && result.verdict === "verified" && result.action === "auto" && result.status !== "invalid_response"
    );
    return allAccepted
      ? { accepted: true, reason: "all_claims_verified" }
      : { accepted: false, reason: "unresolved_claim_results" };
  }
  return { accepted: false, reason: "not_a_completion_check" };
}

export function applyTaskGuardPrompt(payload = {}, env = process.env) {
  if (!taskGuardEnabled(env)) return;
  const sid = sessionId(payload);
  if (!TaskGuard) {
    audit({ type: "task_guard_unavailable", sessionID: sid, reason: "task-guard.js missing" }, env);
    return;
  }
  const text = typeof payload.prompt === "string" ? payload.prompt.trim() : "";
  if (!text) return;
  const record = loadGuardRecord(sid, env) || newGuardRecord();
  const turnId = String(payload.turn_id ?? payload.turnId ?? "");
  if (turnId && record.lastPromptId === turnId) return;
  const first = !record.lastPromptText && !record.lastPromptId;
  const previousText = record.lastPromptText;
  record.lastPromptText = text;
  record.lastPromptId = turnId;
  if (!first && isFollowUpPrompt(text) && !isFollowUpPrompt(previousText)) {
    saveGuardRecord(sid, record, env);
    return;
  }
  const change = TaskGuard.setObjective(record.guard, text);
  flushGuardWarningEvents(sid, record.guard, env);
  if (first || change.changed) {
    audit({
      type: first ? "task_guard_started" : "task_guard_redirect",
      sessionID: sid,
      objective: record.guard.objective.slice(0, 120),
    }, env);
  }
  saveGuardRecord(sid, record, env);
}

function observeTaskGuardTool(payload, env) {
  const sid = sessionId(payload);
  if (!TaskGuard) {
    audit({ type: "task_guard_unavailable", sessionID: sid, reason: "task-guard.js missing" }, env);
    return null;
  }
  const record = loadGuardRecord(sid, env) || newGuardRecord();
  const response = payload.tool_response ?? payload.toolResponse ?? payload.result ?? payload.output;
  const tool = bareToolName(payload);
  let failureState = toolResponseFailureState(response);
  if (failureState === undefined && SHELL_TOOL_RE.test(tool)) {
    failureState = transcriptToolResponseFailureState(payload);
  }
  const advisory = TaskGuard.observeToolResult(record.guard, {
    tool,
    args: payloadInput(payload),
    ok: failureState !== true,
    output: toolResponseText(response),
  });
  flushGuardWarningEvents(sid, record.guard, env);
  if (!advisory) {
    saveGuardRecord(sid, record, env);
    return null;
  }
  const detected = TaskGuard.lastDetection(record.guard);
  auditGuardAdvisory(sid, advisory, "local", detected, env);
  if (detected) {
    TaskGuard.markWarningDelivered(record.guard, detected.id);
    flushGuardWarningEvents(sid, record.guard, env);
  }
  saveGuardRecord(sid, record, env);
  return postToolContext(advisory);
}

export async function postToolUseWithDrift(payload = {}, env = process.env, options = {}) {
  const result = postToolUse(payload, env);
  if (!taskGuardEnabled(env) || !TaskGuard || !TaskGuardDecision || !taskGuardDriftEnabled(env) || isSecondJudgeCall(payload)) {
    return result;
  }
  const sid = sessionId(payload);
  const record = loadGuardRecord(sid, env);
  if (!record) return result;
  const localText = result && result.hookSpecificOutput && result.hookSpecificOutput.additionalContext;
  const after = TaskGuard.shouldRequestDriftCheck(record.guard) || !!localText;
  if (!after) return result;
  let transport = options.taskGuardTransport;
  if (!transport && env.OPENROUTER_API_KEY) {
    transport = TaskGuardDecision.defaultFetchTransport({
      apiKey: env.OPENROUTER_API_KEY,
      baseUrl: env.SECONDJUDGE_OPENROUTER_BASE_URL || "https://openrouter.ai/api",
      model: env.SECONDJUDGE_TASK_GUARD_MODEL || TaskGuardDecision.PINNED_MODEL,
      timeoutMs: Number(env.SECONDJUDGE_TASK_GUARD_REQUEST_TIMEOUT_MS) || TaskGuardDecision.DEFAULTS.perRequestTimeoutMs,
    });
  }
  if (!transport) return result;
  record.budget = record.budget || guardBudget(env);
  if (!record.budget) return result;
  let driftText = null;
  try {
    const drift = await TaskGuardDecision.runDriftCheck({
      snapshot: record.guard,
      budget: record.budget,
      transport,
      model: env.SECONDJUDGE_TASK_GUARD_MODEL || TaskGuardDecision.PINNED_MODEL,
    });
    TaskGuard.noteDecisionCheck(record.guard);
    if (drift.advisory) {
      const detected = TaskGuard.recordDetection(record.guard, {
        type: "drift_" + String(drift.choice || "warning"),
        source: "drift",
        baseKeys: [],
      });
      auditGuardAdvisory(sid, drift.advisory, "drift", detected, env);
      if (detected) {
        TaskGuard.markWarningDelivered(record.guard, detected.id);
        flushGuardWarningEvents(sid, record.guard, env);
      }
      driftText = drift.advisory;
    }
    audit({
      type: "task_guard_drift",
      sessionID: sid,
      action: drift.action,
      choice: drift.choice,
      confidence: drift.confidence,
      error: drift.error,
      budget: TaskGuardDecision.budgetSnapshot(record.budget),
    }, env);
  } catch (error) {
    audit({
      type: "task_guard_drift",
      sessionID: sid,
      action: "error",
      error: String(error && error.message || error).slice(0, 160),
    }, env);
  }
  saveGuardRecord(sid, record, env);
  if (!driftText) return result;
  const text = localText ? localText + "\n\n" + driftText : driftText;
  return postToolContext(text);
}

export function loadState(sessionId, env = process.env) {
  try {
    const raw = JSON.parse(fs.readFileSync(sessionFile(sessionId, env), "utf8"));
    return {
      dirty: raw.dirty === true,
      judgedSinceDirty: raw.judgedSinceDirty === true,
      judgeCalls: Number.isFinite(raw.judgeCalls) ? raw.judgeCalls : 0,
      dirtyEvents: Number.isFinite(raw.dirtyEvents) ? raw.dirtyEvents : 0,
    };
  } catch {
    return emptyState();
  }
}

export function saveState(sessionId, state, env = process.env) {
  const file = sessionFile(sessionId, env);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state), "utf8");
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function readConfigDir(cwd) {
  const candidates = [
    path.join(cwd, "backlog.config.yml"),
    path.join(cwd, "backlog", "config.yml"),
    path.join(cwd, ".backlog", "config.yml"),
  ];
  for (const file of candidates) {
    try {
      const text = fs.readFileSync(file, "utf8");
      const match = text.match(/^backlog_directory:\s*["']?([^"'\r\n#]+)/m);
      if (match && match[1]) return match[1].trim();
    } catch {}
  }
  return null;
}

export function findBacklogConfigFiles(cwd) {
  const dirs = new Set(["backlog", ".backlog"]);
  const configured = readConfigDir(cwd);
  if (configured) dirs.add(configured);
  const files = [path.join(cwd, "backlog.config.yml")];
  for (const dir of dirs) {
    files.push(path.join(cwd, dir, "config.yml"));
    files.push(path.join(cwd, dir, "config.yaml"));
  }
  return files;
}

export function findTaskFile(cwd, id) {
  const dirs = new Set(["backlog", ".backlog"]);
  const configured = readConfigDir(cwd);
  if (configured) dirs.add(configured);
  const re = new RegExp("^" + escapeRegExp(id) + "(?:\\s+-|\\s|\\.md)", "i");
  const stack = [];
  for (const dir of dirs) stack.push(path.join(cwd, dir, "tasks"));
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md") && re.test(entry.name)) {
        return { file: full, content: fs.readFileSync(full, "utf8") };
      }
    }
  }
  return null;
}

export function parseStatusChange(command) {
  if (!/\bbacklog(?:\.ps1|\.cmd|\.exe)?\s+task\s+edit\b/i.test(command)) return null;
  const match = command.match(/(?:^|\s)(?:-s|--status)(?:=|\s+)(?:"([^"]+)"|'([^']+)'|([^\s"']+))/i);
  if (!match) return null;
  const status = (match[1] || match[2] || match[3] || "").trim();
  if (status.toLowerCase() !== "done") return null;
  const ids = Array.from(new Set(command.match(/\b[A-Za-z][A-Za-z0-9]*-\d+(?:\.\d+)*\b/g) || []));
  return { status, ids };
}

export function injectDod(cwd) {
  for (const file of findBacklogConfigFiles(cwd)) {
    try {
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (/^definition_of_done:/m.test(text)) return file;
      const prefix = text.endsWith("\n") ? "" : "\n";
      const block = prefix + "definition_of_done:\n  - \"" + DOD_ITEM + "\"\n";
      fs.writeFileSync(file, text + block, "utf8");
      return file;
    } catch {}
  }
  return null;
}

export function commandFromInput(input) {
  if (typeof input === "string") return input;
  if (Array.isArray(input)) return input.map(String).join(" ");
  if (!input || typeof input !== "object") return "";
  const value = input.command ?? input.cmd ?? input.script ?? input.command_line ?? input.commandLine;
  if (Array.isArray(value)) return value.map(String).join(" ");
  return value == null ? "" : String(value);
}

function rawToolName(payload) {
  return String(payload.tool_name ?? payload.toolName ?? "");
}

function bareToolName(payload) {
  return rawToolName(payload).replace(/^functions\./i, "");
}

export function sessionId(payload) {
  return String(payload.session_id ?? payload.sessionId ?? "default");
}

export function cwdOf(payload) {
  return payload.cwd || payload.workdir || payload.directory || process.cwd();
}

export function isAdjudicativeSecondJudgeCall(payload = {}) {
  if (!isSecondJudgeCall(payload)) return false;
  const raw = rawToolName(payload);
  const withoutMcpServer = raw.replace(MCP_SERVER_PREFIX_RE, "");
  return ADJUDICATIVE_TOOL_RE.test(withoutMcpServer);
}

function adjudicativeKind(payload = {}) {
  if (!isAdjudicativeSecondJudgeCall(payload)) return null;
  const withoutMcpServer = rawToolName(payload).replace(MCP_SERVER_PREFIX_RE, "");
  const match = withoutMcpServer.match(/(?:^|[._:/-])(gate|verify|review)$/i);
  return match ? match[1].toLowerCase() : null;
}

function judgeToolResponse(payload = {}) {
  for (const key of ["tool_response", "toolResponse", "response"]) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) return payload[key];
  }
  return null;
}

function payloadInput(payload) {
  return payload.tool_input ?? payload.toolInput ?? payload.args ?? null;
}

function isSecondJudgeCall(payload) {
  const raw = rawToolName(payload);
  const bare = bareToolName(payload).toLowerCase();
  return /secondjudge/i.test(raw) || /^secondjudge_/i.test(bare);
}

export function strictEnabled(env = process.env) {
  const value = String(env.SECONDJUDGE_GATE_STRICT ?? "").trim().toLowerCase();
  return value === "1" || value === "true";
}

export function preToolUse(payload = {}, env = process.env) {
  if (!SHELL_TOOL_RE.test(bareToolName(payload))) return null;
  const command = commandFromInput(payloadInput(payload));
  const change = parseStatusChange(command);
  if (!change || !change.ids.length) return null;
  const cwd = cwdOf(payload);
  const sid = sessionId(payload);
  for (const id of change.ids) {
    const task = findTaskFile(cwd, id);
    if (!task) continue;
    const hasGateReceipt = RECEIPT_RE.test(task.content);
    const hasOperatorOverride = OPERATOR_OVERRIDE_RE.test(task.content);
    if (!hasGateReceipt && !hasOperatorOverride) {
      audit({ type: "blocked", sessionID: sid, task: id, cwd }, env);
      return {
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason:
            "Second Judge gate blocked marking " +
            id +
            " Done. The task has no accepted secondjudge_gate receipt. " +
            "Run secondjudge_gate on the final diff, test output, and claims first. " +
            "Only if it auto-accepts, run: backlog task edit " +
            id +
            ' --append-notes "🧑‍⚖️ Second Judge: ✅ Checked and approved — no action needed. (secondjudge_gate; <x/y> statements confirmed)" and then mark Done. ' +
            "If it does not auto-accept, leave the task In Progress and report the unresolved items. " +
            "Alternatively, only when the user explicitly authorizes completion, append: backlog task edit " +
            id +
            ' --append-notes "Operator override: user explicitly authorized completion." and then mark Done. Never add that override on your own initiative.',
        },
      };
    }
    if (!hasGateReceipt && hasOperatorOverride) {
      audit({ type: "operator_override", sessionID: sid, task: id, cwd }, env);
    }
  }
  return null;
}

export function postToolUse(payload = {}, env = process.env) {
  const sid = sessionId(payload);
  const rawTool = rawToolName(payload);

  if (isSecondJudgeCall(payload)) {
    const state = loadState(sid, env);
    const adjudicative = isAdjudicativeSecondJudgeCall(payload);
    const kind = adjudicativeKind(payload);
    const acceptance = kind === "gate" || kind === "verify" ? judgeAcceptance(kind, judgeToolResponse(payload)) : null;
    state.judgeCalls += 1;
    if (adjudicative) state.judgedSinceDirty = true;
    saveState(sid, state, env);
    audit({ type: "judge_call", sessionID: sid, tool: rawTool, adjudicative }, env);
    if (acceptance) {
      audit(
        {
          type: "judge_result",
          sessionID: sid,
          tool: rawTool,
          kind,
          accepted: acceptance.accepted,
          reason: acceptance.reason,
          ...(acceptance.diagnostic ? { diagnostic: acceptance.diagnostic } : {}),
        },
        env
      );
      if (kind === "gate") {
        launchShadowEvaluation({ cwd: cwdOf(payload), sessionID: sid, accepted: acceptance.accepted, kind, env });
      }
    }
    return null;
  }

  const tool = bareToolName(payload);
  const command = commandFromInput(payloadInput(payload));
  const cwd = cwdOf(payload);

  if (SHELL_TOOL_RE.test(tool) && /\bbacklog(?:\.ps1|\.cmd|\.exe)?\s+init\b/i.test(command)) {
    const file = injectDod(cwd);
    if (file) audit({ type: "dod_injected", sessionID: sid, file }, env);
  }

  let dirty = MUTATING_TOOL_RE.test(tool);
  if (!dirty && SHELL_TOOL_RE.test(tool) && command && MUTATING_BASH_RE.test(command)) dirty = true;
  if (dirty) {
    const state = loadState(sid, env);
    state.dirty = true;
    state.dirtyEvents += 1;
    state.judgedSinceDirty = false;
    saveState(sid, state, env);
  }

  if (taskGuardEnabled(env)) return observeTaskGuardTool(payload, env);
  return null;
}

export function userPromptSubmit(payload = {}, env = process.env) {
  applyTaskGuardPrompt(payload, env);
  const state = loadState(sessionId(payload), env);
  if (!(state.dirty && !state.judgedSinceDirty)) return null;
  return {
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: REMINDER,
    },
  };
}

export function stopHook(payload = {}, env = process.env) {
  const sid = sessionId(payload);
  let guardSummary = null;
  if (taskGuardEnabled(env) && TaskGuard) {
    const guardRecord = loadGuardRecord(sid, env);
    if (guardRecord && guardRecord.guard) {
      TaskGuard.closeOpenWarnings(guardRecord.guard, "session_idle");
      flushGuardWarningEvents(sid, guardRecord.guard, env);
      saveGuardRecord(sid, guardRecord, env);
      guardSummary = {
        guardSteps: guardRecord.guard.totalSteps,
        guardWarnings: TaskGuard.warningSummary(guardRecord.guard),
        ...(guardRecord.budget && TaskGuardDecision ? { guardBudget: TaskGuardDecision.budgetSnapshot(guardRecord.budget) } : {}),
      };
    }
  }
  const state = loadState(sid, env);
  const pending = state.dirty && !state.judgedSinceDirty;
  const stopHookActive = payload.stop_hook_active === true;
  const strict = strictEnabled(env);
  const record = {
    type: "stop",
    sessionID: sid,
    dirty: state.dirty,
    judgedSinceDirty: state.judgedSinceDirty,
    judgeCalls: state.judgeCalls,
    dirtyEvents: state.dirtyEvents,
    unjudged: pending,
    mode: strict ? "strict" : "advisory",
    stopHookActive,
    ...(guardSummary || {}),
  };
  if (!pending) {
    audit(record, env);
    return null;
  }
  const text =
    REMINDER + " If the work is not finished, report what remains instead of claiming completion.";
  if (strict && !stopHookActive) {
    audit({ ...record, action: "block" }, env);
    return { decision: "block", reason: text };
  }
  audit({ ...record, action: stopHookActive ? "advisory_stop_hook_active" : "advisory" }, env);
  return { systemMessage: text };
}

export function runHook(mode, payload = {}, env = process.env) {
  switch (mode) {
    case "pre-tool-use":
      return preToolUse(payload, env);
    case "post-tool-use":
      return postToolUse(payload, env);
    case "user-prompt-submit":
      return userPromptSubmit(payload, env);
    case "stop":
      return stopHook(payload, env);
    default:
      return null;
  }
}

export async function runHookAsync(mode, payload = {}, env = process.env, options = {}) {
  if (mode === "post-tool-use") return postToolUseWithDrift(payload, env, options);
  return runHook(mode, payload, env);
}

async function readStdin(stream = process.stdin) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

async function main() {
  const mode = String(process.argv[2] || "");
  const valid = new Set(["pre-tool-use", "post-tool-use", "user-prompt-submit", "stop"]);
  if (!valid.has(mode)) return;
  try {
    const raw = await readStdin();
    let payload = {};
    if (raw.trim() !== "") {
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("hook payload must be a JSON object");
        }
        payload = parsed;
      } catch (error) {
        audit({ type: "error", mode, message: "invalid hook payload" }, process.env);
        return;
      }
    }
    const output = await runHookAsync(mode, payload, process.env);
    if (output) process.stdout.write(JSON.stringify(output) + "\n");
  } catch (error) {
    audit({ type: "error", mode, message: error && error.message ? error.message : String(error) }, process.env);
  }
}

function isDirectRun() {
  try {
    const entry = process.argv[1];
    if (!entry) return false;
    const a = path.resolve(entry);
    const b = path.resolve(fileURLToPath(import.meta.url));
    return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  main()
    .catch(() => {})
    .finally(() => {
      process.exitCode = 0;
    });
}
