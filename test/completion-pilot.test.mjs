import test from "node:test";
import assert from "node:assert/strict";
import { analyzeRunnerEntries, filterAuditLinesForSessions, opencodeSessionIds, summarizeAuditLines } from "../scripts/completion-pilot.mjs";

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
    JSON.stringify({ type: "step_start", sessionID: "ses_pilot" }),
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
