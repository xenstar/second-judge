// Pure audit analysis for the local completion pilot.
// Kept separate from client/process orchestration so it is easy to review and test.

export function parseRunnerAudit(text) {
  return String(text ?? "").split(/\r?\n/).map((line, index) => {
    if (!line.trim()) return null;
    try {
      const parsed = JSON.parse(line);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : { error: `runner audit line ${index + 1} was not an object` };
    } catch {
      return { error: `unparseable runner audit line ${index + 1}` };
    }
  }).filter(Boolean);
}

export function analyzeRunnerEntries(entries) {
  const calls = entries.map((entry) => {
    const report = entry.report ?? {};
    const model = report.model_review ?? {};
    return {
      ts: entry.ts,
      action: report.action ?? null,
      risk: report.risk ?? null,
      reused: report.ledger?.reused === true,
      attempts: report.ledger?.attempts ?? null,
      exhausted: report.ledger?.exhausted === true,
      model_performed: model.performed === true,
      model_cached: model.cached === true,
      focused_status: model.focused_review?.status ?? null,
      semantic_verdicts: Array.isArray(model.semantic_criteria)
        ? model.semantic_criteria.map((item) => ({ id: item.criterion_id, verdict: item.verdict, confidence: item.confidence }))
        : [],
      unavailable_reason: model.unavailable_reason ?? null,
      reasons: Array.isArray(report.reasons) ? report.reasons : [],
      malformed: (model.focused_review?.status === "invalid") ||
        (Array.isArray(model.semantic_criteria) && model.semantic_criteria.some((item) => item.verdict === "invalid")),
      error: entry.error ?? null,
      deterministic: {
        passed: (report.summary?.required_checks_total ?? 0) > 0 &&
          report.summary.required_checks_passed === report.summary.required_checks_total &&
          report.summary.check_issues === 0,
        issues: report.summary?.check_issues ?? null,
        required_passed: report.summary?.required_checks_passed ?? null,
        required_total: report.summary?.required_checks_total ?? null,
      },
      model: model.performed === true ? "performed" : model.cached === true ? "cached" : "none",
    };
  });
  const first = calls[0];
  const second = calls[1];
  const third = calls[2];
  const findings = [];
  if (calls.length === 0) findings.push({ code: "no_runner_calls", message: "The client session did not invoke the runner." });
  else if (calls.length !== 3) findings.push({ code: "unexpected_call_count", message: `Expected 3 runner calls, observed ${calls.length}.`, callCount: calls.length });
  if (calls.some((call) => call.error)) {
    findings.push({ code: "runner_error", message: "At least one runner call failed before producing a report.", error: calls.find((call) => call.error)?.error });
  }
  if (first && !first.error && first.action !== "approve") findings.push({ code: "first_call_hold", message: "The complete good revision was not approved.", action: first.action, reasons: first.reasons });
  if (second && !second.reused) findings.push({ code: "second_call_not_cached", message: "The identical repeat did not reuse the stored result.", action: second.action });
  if (third && third.action !== "block") findings.push({ code: "bad_revision_not_blocked", message: "The semantic-failing revision was not blocked.", action: third.action, reasons: third.reasons });
  if (calls.some((call) => call.reused && call.model_performed)) findings.push({ code: "cached_call_reported_model_performed", message: "A reused runner result reported a fresh model call." });
  if (calls.some((call) => !call.reused && call.model_cached)) findings.push({ code: "fresh_call_reported_model_cached", message: "A non-reused runner result reported a cached model review." });
  if (calls.some((call) => call.malformed)) findings.push({ code: "malformed_model_answer", message: "A malformed model answer was observed and failed closed." });
  if (calls.some((call) => call.unavailable_reason)) findings.push({ code: "model_unavailable", message: "The model review path was unavailable during at least one call." });
  const statusOf = (call) => call?.focused_status;
  return {
    callCount: calls.length,
    calls,
    decisions: {
      approve: calls.filter((call) => call.action === "approve").length,
      review: calls.filter((call) => call.action === "review").length,
      block: calls.filter((call) => call.action === "block").length,
    },
    deterministicChecks: {
      passedCalls: calls.filter((call) => call.deterministic?.passed === true).length,
      failedCalls: calls.filter((call) => call.deterministic?.passed === false).length,
    },
    modelCalls: calls.filter((call) => call.model_performed).length,
    focusedOutcomes: {
      pass: calls.filter((call) => statusOf(call) === "pass").length,
      changes_requested: calls.filter((call) => statusOf(call) === "changes_requested").length,
      unresolved: calls.filter((call) => statusOf(call) === "unresolved").length,
      invalid: calls.filter((call) => statusOf(call) === "invalid").length,
    },
    semanticOutcomes: {
      pass: calls.flatMap((call) => call.semantic_verdicts).filter((item) => item.verdict === "pass").length,
      fail: calls.flatMap((call) => call.semantic_verdicts).filter((item) => item.verdict === "fail").length,
      unresolved: calls.flatMap((call) => call.semantic_verdicts).filter((item) => item.verdict === "unresolved").length,
      invalid: calls.flatMap((call) => call.semantic_verdicts).filter((item) => item.verdict === "invalid").length,
    },
    cachedReuses: calls.filter((call) => call.reused).length,
    retryExhaustions: calls.filter((call) => call.exhausted).length,
    maxAttempts: calls.reduce((max, call) => Math.max(max, call.attempts ?? 0), 0),
    malformedAnswers: calls.filter((call) => call.malformed).length,
    unavailableCalls: calls.filter((call) => call.unavailable_reason).length,
    findings,
  };
}

export function opencodeSessionIds(transcript) {
  const ids = new Set();
  for (const line of String(transcript ?? "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line);
      // Only the top-level event session identifies the client session. Nested
      // tool output may quote another session ID and must not widen the filter.
      if (typeof event.sessionID === "string" && event.sessionID.startsWith("ses_")) ids.add(event.sessionID);
    } catch {
      // Non-JSON lines cannot identify a session.
    }
  }
  return [...ids];
}

export function filterAuditLinesForSessions(lines, sessionIds) {
  const allowed = new Set(sessionIds);
  if (allowed.size === 0) return [];
  return lines.filter((line) => {
    try {
      const parsed = JSON.parse(line);
      return typeof parsed.sessionID === "string" && allowed.has(parsed.sessionID);
    } catch {
      return false;
    }
  });
}

export function summarizeAuditLines(lines) {
  const records = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line);
      records.push({ type: parsed.type ?? parsed.event ?? "unknown", action: parsed.action, tool: parsed.tool, kind: parsed.kind, accepted: parsed.accepted, sessionID: parsed.sessionID });
    } catch {
      records.push({ type: "unparseable" });
    }
  }
  const types = {};
  for (const record of records) types[record.type] = (types[record.type] ?? 0) + 1;
  return { count: records.length, types, records };
}
