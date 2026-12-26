import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { checkCompletion, type CompletionRunnerReport } from "./completion-runner.js";

export type ShadowStrict = { kind: "gate"; accepted: boolean };
export type ShadowComparison =
  | "agree_approve"
  | "strict_accept_candidate_hold"
  | "candidate_approve_strict_hold"
  | "both_hold"
  | "unavailable";

export const SHADOW_FEEDBACK_VERDICTS = [
  "false_approval",
  "false_hold",
  "correct_approval",
  "correct_hold",
  "correction_useful",
  "resolved_after_correction",
  "not_resolved",
  "other",
] as const;
export type ShadowFeedbackVerdict = (typeof SHADOW_FEEDBACK_VERDICTS)[number];

const AUDIT_MAX_BYTES = 5 * 1024 * 1024;
const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

function cleanText(value: unknown, limit = 300): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/(?:sk|key|token|secret)[-_A-Za-z0-9]{8,}/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function appendAudit(path: string, record: Record<string, unknown>): void {
  const file = resolve(path);
  mkdirSync(dirname(file), { recursive: true });
  try {
    if (existsSync(file) && statSync(file).size >= AUDIT_MAX_BYTES) {
      const backup = file + ".1";
      try { unlinkSync(backup); } catch {}
      renameSync(file, backup);
    }
  } catch {}
  appendFileSync(file, JSON.stringify({ ts: new Date().toISOString(), ...record }) + "\n", "utf8");
}

export function compareShadow(strict: ShadowStrict | undefined, action: string | undefined): ShadowComparison {
  if (!strict || !action) return "unavailable";
  const candidateApproves = action === "approve";
  if (strict.accepted && candidateApproves) return "agree_approve";
  if (strict.accepted && !candidateApproves) return "strict_accept_candidate_hold";
  if (!strict.accepted && candidateApproves) return "candidate_approve_strict_hold";
  return "both_hold";
}

function summarizeReport(report: CompletionRunnerReport, input: { client?: string; sessionID?: string; strict?: ShadowStrict }): Record<string, unknown> {
  const reasonCodes = Array.isArray(report.reasons) ? report.reasons.map((reason) => cleanText(reason, 180)).slice(0, 12) : [];
  const nextActions = Array.isArray(report.next_actions) ? report.next_actions.map((action) => cleanText(action, 320)).slice(0, 8) : [];
  const model = report.model_review;
  const idSource = JSON.stringify({
    ts: new Date().toISOString(),
    client: input.client ?? null,
    sessionID: input.sessionID ?? null,
    task: report.task,
    revision: report.revision,
    action: report.action,
    strict: input.strict ?? null,
  });
  return {
    type: "shadow_result",
    id: createHash("sha256").update(idSource).digest("hex").slice(0, 16),
    status: "evaluated",
    advisory: true,
    client: input.client ? cleanText(input.client, 32) : null,
    sessionID: input.sessionID ? cleanText(input.sessionID, 120) : null,
    task: cleanText(report.task, 80),
    action: report.action,
    risk: report.risk,
    revision: { head: report.revision.head, diff_digest: report.revision.diff_digest },
    strict: input.strict ?? null,
    comparison: compareShadow(input.strict, report.action),
    reasons: reasonCodes,
    checks: {
      passed: report.summary.required_checks_passed,
      total: report.summary.required_checks_total,
      issues: report.summary.check_issues,
      codes: report.checks.issues.map((issue) => cleanText(issue.code, 64)).slice(0, 12),
    },
    criteria: {
      passed: report.summary.required_criteria_passed,
      total: report.summary.required_criteria_total,
      issues: report.summary.criterion_issues,
      codes: report.criteria.issues.map((issue) => cleanText(issue.code, 64)).slice(0, 12),
    },
    model_review: {
      enabled: model.enabled,
      performed: model.performed,
      cached: model.cached,
      model: model.model,
      min_confidence: model.min_confidence,
      focused_review: {
        status: model.focused_review.status,
        confidence: model.focused_review.confidence,
        scores: model.focused_review.scores,
      },
      semantic_criteria: model.semantic_criteria.map((item) => ({
        criterion_id: cleanText(item.criterion_id, 64),
        verdict: item.verdict,
        confidence: item.confidence,
      })),
      unavailable_reason: model.unavailable_reason ? cleanText(model.unavailable_reason, 180) : null,
    },
    ledger: {
      reused: report.ledger.reused,
      attempts: report.ledger.attempts,
      exhausted: report.ledger.exhausted,
    },
    next_actions: nextActions,
  };
}

function errorCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/No private completion policy exists/i.test(message)) return "policy_missing";
  if (/absolute Git repository|Git repository root/i.test(message)) return "invalid_repository";
  return "shadow_failed";
}

export async function runShadow(input: {
  repo: string;
  audit: string;
  env?: NodeJS.ProcessEnv;
  client?: string;
  sessionID?: string;
  strict?: ShadowStrict;
}): Promise<{ status: "evaluated" | "error"; record: Record<string, unknown> }> {
  const env = input.env ?? process.env;
  let record: Record<string, unknown>;
  try {
    const report = await checkCompletion(input.repo, env);
    record = summarizeReport(report, { client: input.client, sessionID: input.sessionID, strict: input.strict });
  } catch (error) {
    record = {
      type: "shadow_error",
      status: "error",
      advisory: true,
      code: errorCode(error),
      client: input.client ? cleanText(input.client, 32) : null,
      sessionID: input.sessionID ? cleanText(input.sessionID, 120) : null,
      strict: input.strict ?? null,
      comparison: "unavailable",
      message: cleanText(error instanceof Error ? error.message : error, 240),
    };
  }
  appendAudit(input.audit, record);
  return { status: record.status === "evaluated" ? "evaluated" : "error", record };
}

export interface ShadowFeedback {
  id: string;
  verdict: ShadowFeedbackVerdict;
  note?: string;
  ts?: string;
}

export function recordShadowFeedback(input: { audit: string; id: string; verdict: string; note?: string }): Record<string, unknown> {
  if (!SHADOW_FEEDBACK_VERDICTS.includes(input.verdict as ShadowFeedbackVerdict)) {
    throw new Error("Feedback verdict must be one of: " + SHADOW_FEEDBACK_VERDICTS.join(", "));
  }
  if (!input.id.trim()) throw new Error("Feedback requires a shadow record id.");
  const record = {
    type: "shadow_feedback",
    targetId: cleanText(input.id, 64),
    verdict: input.verdict,
    ...(input.note ? { note: cleanText(input.note, 500) } : {}),
  };
  appendAudit(input.audit, record);
  return record;
}

export function analyzeShadowAudit(lines: string[] | unknown[]) {
  const results: Array<Record<string, any>> = [];
  const errors: Array<Record<string, any>> = [];
  const feedback: ShadowFeedback[] = [];
  let unparseable = 0;
  for (const raw of lines) {
    let record: unknown;
    if (typeof raw === "string") {
      if (!raw.trim()) continue;
      try { record = JSON.parse(raw); } catch { unparseable += 1; continue; }
    } else record = raw;
    if (!isObject(record)) { unparseable += 1; continue; }
    if (record.type === "shadow_result") results.push(record);
    else if (record.type === "shadow_error") errors.push(record);
    else if (record.type === "shadow_feedback" && typeof record.targetId === "string" && SHADOW_FEEDBACK_VERDICTS.includes(record.verdict as ShadowFeedbackVerdict)) {
      feedback.push({ id: record.targetId, verdict: record.verdict as ShadowFeedbackVerdict, note: typeof record.note === "string" ? record.note : undefined, ts: typeof record.ts === "string" ? record.ts : undefined });
    }
  }
  const latestFeedback = new Map<string, ShadowFeedback>();
  for (const item of feedback) latestFeedback.set(item.id, item);
  const feedbackFor = (id: string) => latestFeedback.get(id)?.verdict;
  const count = (predicate: (row: Record<string, any>) => boolean) => results.filter(predicate).length;
  const byAction: Record<string, number> = {};
  const byComparison: Record<string, number> = {};
  const byRisk: Record<string, number> = {};
  const byClient: Record<string, number> = {};
  for (const row of results) {
    const action = String(row.action ?? "unknown");
    const comparison = String(row.comparison ?? "unknown");
    const risk = String(row.risk ?? "unknown");
    const client = String(row.client ?? "unknown");
    byAction[action] = (byAction[action] ?? 0) + 1;
    byComparison[comparison] = (byComparison[comparison] ?? 0) + 1;
    byRisk[risk] = (byRisk[risk] ?? 0) + 1;
    byClient[client] = (byClient[client] ?? 0) + 1;
  }
  const feedbackCounts: Record<string, number> = {};
  for (const item of latestFeedback.values()) feedbackCounts[item.verdict] = (feedbackCounts[item.verdict] ?? 0) + 1;
  const listByComparison = (comparison: string) => results.filter((row) => row.comparison === comparison).map((row) => ({ id: row.id, task: row.task, client: row.client, action: row.action, risk: row.risk, feedback: feedbackFor(String(row.id)) ?? null }));
  const falseApprovals = results.filter((row) => feedbackFor(String(row.id)) === "false_approval");
  const falseHolds = results.filter((row) => feedbackFor(String(row.id)) === "false_hold");
  const candidateApproveStrictHold = listByComparison("candidate_approve_strict_hold");
  const likelyRecoveries = candidateApproveStrictHold.filter((row) => row.feedback !== "false_approval" && row.feedback !== "correct_hold");
  const strictAcceptCandidateHold = listByComparison("strict_accept_candidate_hold");
  const corrections = results.filter((row) => row.action === "block" && Array.isArray(row.next_actions) && row.next_actions.length > 0);
  const modelCalls = count((row) => row.model_review?.performed === true);
  const cachedReuses = count((row) => row.model_review?.cached === true || row.ledger?.reused === true);
  const retries = count((row) => row.ledger?.reused !== true && Number(row.ledger?.attempts ?? 0) > 0);
  const malformed = count((row) => row.model_review?.focused_review?.status === "invalid" || (Array.isArray(row.model_review?.semantic_criteria) && row.model_review.semantic_criteria.some((item: any) => item?.verdict === "invalid")));
  const unavailable = count((row) => Boolean(row.model_review?.unavailable_reason));
  const laterApprovedAfterBlock: Array<{ task: string; blockId: string; approveId: string }> = [];
  for (let i = 0; i < results.length; i++) {
    const blocked = results[i];
    if (blocked.action !== "block" && blocked.action !== "review") continue;
    for (let j = i + 1; j < results.length; j++) {
      const later = results[j];
      if (later.task === blocked.task && later.client === blocked.client && later.revision?.diff_digest !== blocked.revision?.diff_digest && later.action === "approve") {
        laterApprovedAfterBlock.push({ task: String(blocked.task), blockId: String(blocked.id), approveId: String(later.id) });
        break;
      }
    }
  }
  const feedbackRows = [...latestFeedback.values()].map((item) => ({ ...item, record: results.find((row) => row.id === item.id) ?? null }));
  return {
    policy: "advisory-shadow-evaluation",
    generatedAt: new Date().toISOString(),
    totals: {
      shadowResults: results.length,
      shadowErrors: errors.length,
      unparseable,
      feedback: latestFeedback.size,
      byAction,
      byRisk,
      byClient,
      byComparison,
      modelCalls,
      cachedReuses,
      retryEvaluations: retries,
      malformedAnswers: malformed,
      unavailableReviews: unavailable,
      retryExhausted: count((row) => row.ledger?.exhausted === true),
    },
    feedback: feedbackCounts,
    disagreements: {
      candidateApprovesWhileStrictHolds: candidateApproveStrictHold.length,
      candidateHoldsWhileStrictAccepts: strictAcceptCandidateHold.length,
      rows: results.filter((row) => String(row.comparison ?? "").includes("hold") || String(row.comparison ?? "").startsWith("candidate_approve")).map((row) => ({ id: row.id, task: row.task, client: row.client, comparison: row.comparison, action: row.action, feedback: feedbackFor(String(row.id)) ?? null })),
    },
    quality: {
      likelyRecoveries: likelyRecoveries.map((row) => row.id),
      confirmedCorrectApprovals: results.filter((row) => feedbackFor(String(row.id)) === "correct_approval").map((row) => row.id),
      confirmedCorrectHolds: results.filter((row) => feedbackFor(String(row.id)) === "correct_hold").map((row) => row.id),
      falseApprovals: falseApprovals.map((row) => row.id),
      falseHolds: falseHolds.map((row) => row.id),
      correctionsOffered: corrections.length,
      correctionUseful: [...latestFeedback.values()].filter((item) => item.verdict === "correction_useful").map((item) => item.id),
      resolvedAfterCorrection: [...latestFeedback.values()].filter((item) => item.verdict === "resolved_after_correction").map((item) => item.id),
      notResolved: [...latestFeedback.values()].filter((item) => item.verdict === "not_resolved").map((item) => item.id),
      laterApprovedAfterBlock,
    },
    errors: errors.map((row) => ({ code: row.code, client: row.client, sessionID: row.sessionID, message: row.message, ts: row.ts })),
    feedbackRows,
    results: results.map((row) => ({ id: row.id, ts: row.ts, task: row.task, client: row.client, sessionID: row.sessionID, comparison: row.comparison, action: row.action, risk: row.risk, feedback: feedbackFor(String(row.id)) ?? null })),
  };
}

export function readShadowAudit(audit: string): string[] {
  const file = resolve(audit);
  if (!existsSync(file)) throw new Error("Shadow audit file does not exist: " + file);
  return readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
}

function parseFlags(args: string[]): { positional: string[]; flags: Record<string, string | boolean> } {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i++) {
    const token = args[i]!;
    if (!token.startsWith("--")) { positional.push(token); continue; }
    const eq = token.indexOf("=");
    if (eq > 2) { flags[token.slice(2, eq)] = token.slice(eq + 1); continue; }
    const key = token.slice(2);
    const next = args[i + 1];
    if (next !== undefined && !next.startsWith("--")) { flags[key] = next; i++; } else flags[key] = true;
  }
  return { positional, flags };
}

export async function runCompletionShadowCli(args: string[]): Promise<number> {
  const [command, ...rest] = args;
  const { positional, flags } = parseFlags(rest);
  const audit = typeof flags.audit === "string" ? flags.audit : "";
  try {
    if (command === "shadow") {
      const repo = positional[0];
      if (!repo || !audit) { console.error("Usage: secondjudge-mcp completion shadow <repo> --audit <audit.jsonl> [--client <name>] [--session <id>] [--strict-accepted true|false]"); return 2; }
      const strictFlag = typeof flags["strict-accepted"] === "string" ? flags["strict-accepted"] : "";
      const strict: ShadowStrict | undefined = strictFlag === "true" || strictFlag === "1" ? { kind: "gate", accepted: true } : strictFlag === "false" || strictFlag === "0" ? { kind: "gate", accepted: false } : undefined;
      const result = await runShadow({ repo, audit, client: typeof flags.client === "string" ? flags.client : undefined, sessionID: typeof flags.session === "string" ? flags.session : undefined, strict });
      console.log(JSON.stringify({ tool: "secondjudge_completion_shadow", command: "shadow", ...result }, null, 2));
      return 0;
    }
    if (command === "shadow-report") {
      if (!audit) { console.error("Usage: secondjudge-mcp completion shadow-report --audit <audit.jsonl> [--out <report.json>]"); return 2; }
      const report = analyzeShadowAudit(readShadowAudit(audit));
      if (typeof flags.out === "string") appendReport(flags.out, report);
      console.log(JSON.stringify(report, null, 2));
      return 0;
    }
    if (command === "shadow-feedback") {
      const id = typeof flags.id === "string" ? flags.id : "";
      const verdict = typeof flags.verdict === "string" ? flags.verdict : "";
      if (!audit || !id || !verdict) { console.error("Usage: secondjudge-mcp completion shadow-feedback --audit <audit.jsonl> --id <shadow-id> --verdict <" + SHADOW_FEEDBACK_VERDICTS.join("|") + "> [--note <text>]"); return 2; }
      const record = recordShadowFeedback({ audit, id, verdict, note: typeof flags.note === "string" ? flags.note : undefined });
      console.log(JSON.stringify({ tool: "secondjudge_completion_shadow", command: "shadow-feedback", record }, null, 2));
      return 0;
    }
    console.error("Usage: secondjudge-mcp completion shadow|shadow-report|shadow-feedback ...");
    return 2;
  } catch (error) {
    console.error("Second Judge completion shadow: " + (error instanceof Error ? error.message : String(error)));
    return 1;
  }
}

function appendReport(path: string, report: unknown): void {
  const file = resolve(path);
  mkdirSync(dirname(file), { recursive: true });
  const text = JSON.stringify(report, null, 2) + "\n";
  // Reports are user-requested artifacts; write them atomically next to the target.
  const temp = file + "." + process.pid + ".tmp";
  writeFileSync(temp, text, "utf8");
  renameSync(temp, file);
}
