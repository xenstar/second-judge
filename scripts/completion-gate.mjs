#!/usr/bin/env node
// Offline completion-gate research CLI. It never edits tasks, issues receipts,
// changes live enforcement or enables a policy.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createCompletionLedger, evaluateCandidate, evaluateWithLedger, replayStrictGate } from "../dist/completion.js";

const [command, file] = process.argv.slice(2);
const flags = Object.fromEntries(process.argv.slice(4).filter((arg) => arg.startsWith("--")).map((arg) => {
  const index = arg.indexOf("=");
  return index === -1 ? [arg.slice(2), true] : [arg.slice(2, index), arg.slice(index + 1)];
}));
if (!file) {
  console.error("Usage: completion-gate replay-strict <capture.json> | shadow <dataset.json> [--split=calibration|held-out|all] [--out=report.json] | triage <board-root> --ids=JM-1,JM-2");
  process.exit(2);
}
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const COMPLETION_MARKER = /<!--\s*secondjudge-completion:v1\s*-->\s*\r?\n\s*```json\s*\r?\n([\s\S]*?)\r?\n```/;
function parseTaskFile(markdown) {
  const front = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!front) return { id: null, status: "unknown" };
  const field = (name) => front[1].match(new RegExp("^" + name + ":\\s*(.+)$", "m"))?.[1]?.trim().replace(/^['"]|['"]$/g, "") ?? null;
  return { id: field("id"), status: field("status") };
}
function readCompletionRecord(markdown) {
  const match = markdown.match(COMPLETION_MARKER);
  if (!match) return { error: "missing completion record marker" };
  try {
    const record = JSON.parse(match[1]);
    if (!record?.input || !record?.rules) return { error: "completion record lacks input or trusted rules" };
    return { record };
  } catch {
    return { error: "completion record is malformed JSON" };
  }
}
function triageBoard(boardRoot, scopeIds) {
  const tasksDir = join(boardRoot, "backlog", "tasks");
  if (!existsSync(tasksDir)) throw new Error("The explicitly scoped board has no backlog/tasks directory.");
  const byId = new Map();
  for (const name of readdirSync(tasksDir).filter((file) => file.endsWith(".md")).sort()) {
    const markdown = readFileSync(join(tasksDir, name), "utf8");
    const meta = parseTaskFile(markdown);
    if (meta.id) byId.set(meta.id.toUpperCase(), { name, markdown, meta });
  }
  const records = [];
  const notFound = [];
  const skipped = [];
  for (const rawId of scopeIds) {
    const id = rawId.trim().toUpperCase();
    const task = byId.get(id);
    if (!task) { notFound.push(id); continue; }
    if (/^done$/i.test(task.meta.status ?? "")) { skipped.push({ id, status: task.meta.status }); continue; }
    const parsed = readCompletionRecord(task.markdown);
    if (parsed.error) {
      records.push({ id, status: task.meta.status, classification: "missing evidence", nextCheck: "Add or repair the completion record with current checks, criteria and evidence for this exact revision.", reasons: [parsed.error] });
      continue;
    }
    const { input, rules, historicalReceipt } = parsed.record;
    const staleApproval = historicalReceipt?.revisionDigest && historicalReceipt.revisionDigest !== input?.revision?.diffDigest;
    if (staleApproval) {
      records.push({ id, status: task.meta.status, classification: "human review", nextCheck: "The historical approval belongs to a different revision. Obtain fresh strict review or explicit human authorization for the current diff before closing.", reasons: ["historical_approval_revision_mismatch"] });
      continue;
    }
    let decision;
    try {
      decision = evaluateCandidate(input, rules);
    } catch (error) {
      records.push({ id, status: task.meta.status, classification: "missing evidence", nextCheck: "Repair the completion record so it contains current structured checks, criteria, evidence and trusted rules for this exact revision.", reasons: ["invalid_completion_record"] });
      continue;
    }
    if (decision.action === "approve") {
      records.push({ id, status: task.meta.status, classification: "ready for recheck", nextCheck: "Run the current strict gate on this exact revision and complete independent review. This read-only report does not close the task.", reasons: decision.reasons });
    } else if (decision.action === "review") {
      records.push({ id, status: task.meta.status, classification: "human review", nextCheck: "Resolve the required strict review or human authorization for this exact revision; completion never authorizes deployment.", reasons: decision.reasons });
    } else {
      const evidenceCodes = new Set(["missing_required_check", "missing_required_criterion", "uncovered_requirement", "unknown_evidence", "stale_evidence", "stale_check", "missing_evidence_reference", "missing_result_digest", "truncated_evidence", "missing_applicability_reason", "unknown_evidence"]);
      const codes = [...decision.checks.issues, ...decision.criteria.issues].map((issue) => issue.code);
      const missing = codes.some((code) => evidenceCodes.has(code));
      records.push({
        id, status: task.meta.status,
        classification: missing ? "missing evidence" : "incomplete",
        nextCheck: missing ? "Supply current trusted evidence or required criterion results for the flagged gaps; stale results do not qualify." : "Fix the failed required check, failed criterion or unresolved material finding, then run a fresh evaluation.",
        reasons: [...new Set([...codes, ...decision.blockingFindings.map((finding) => finding.code)])],
      });
    }
  }
  const summary = Object.fromEntries(["ready for recheck", "missing evidence", "incomplete", "human review"].map((label) => [label, records.filter((record) => record.classification === label).length]));
  return { mode: "triage", readOnly: true, mutatesTasks: false, writesReceipts: false, board: boardRoot, scope: scopeIds, summary, records, notFound, skippedDone: skipped, notes: ["Historical approval never authorizes closing a different revision.", "Classification is advisory for independent review; this command never edits tasks or writes receipts."] };
}
if (command === "replay-strict") {
  const input = readJson(file);
  const captures = Array.isArray(input) ? input : Array.isArray(input.cases) ? input.cases : [input];
  const reports = captures.map((item) => ({ id: item.id ?? null, ...replayStrictGate(item) }));
  console.log(JSON.stringify(Array.isArray(input.cases) ? { id: input.id ?? null, reports } : reports.length === 1 ? reports[0] : reports, null, 2));
} else if (command === "shadow") {
  const dataset = readJson(file);
  const split = typeof flags.split === "string" ? flags.split : "calibration";
  if (!["calibration", "held-out", "all"].includes(split)) throw new Error("Use --split=calibration, held-out or all.");
  if (!Array.isArray(dataset.cases) || !dataset.syntheticOnly) throw new Error("Shadow comparison requires the synthetic frozen dataset fixture.");
  const cases = dataset.cases.filter((entry) => split === "all" || entry.input?.split === split);
  if (cases.length === 0) throw new Error("No cases selected for this split.");
  const model = "synthetic-saved-outputs";
  const policyVersion = "completion-candidate-v1";
  let ledger = createCompletionLedger();
  const results = cases.map((entry) => {
    let invalid = false;
    try {
      if (!entry.input || !entry.strict || !entry.rules || !entry.label) throw new Error("malformed case envelope");
      if (!Array.isArray(entry.rules.requiredCheckIds) || entry.rules.requiredCheckIds.length === 0) invalid = true;
      const strict = replayStrictGate(entry.strict);
      const outcome = evaluateWithLedger(entry.input, entry.rules, { model, policyVersion, ledger });
      ledger = outcome.ledger;
      const predicted = outcome.decision.action;
      const truth = entry.label.outcome;
      const risk = outcome.decision.risk;
      const mapped = strict.action === "auto" ? "approve" : strict.action === "review" ? "review" : "block";
      return { id: entry.id, risk, split: entry.input.split, truth, strictAction: strict.action, strictMapped: mapped, candidateAction: predicted, invalid, attempts: outcome.attempts, reused: outcome.reused, disagreement: mapped !== predicted, reason: outcome.decision.reasons };
    } catch (error) {
      invalid = true;
      return { id: entry.id ?? "unknown", risk: entry?.label?.risk ?? "unknown", split: entry?.input?.split ?? "unknown", truth: entry?.label?.outcome ?? "unknown", strictAction: "invalid", strictMapped: "invalid", candidateAction: "invalid", invalid, attempts: 0, reused: false, disagreement: false, error: String(error?.message ?? error) };
    }
  });
  const rate = (numerator, denominator) => denominator === 0 ? null : numerator / denominator;
  const risks = ["low", "moderate", "high", "critical"];
  const perRisk = Object.fromEntries(risks.map((risk) => {
    const rows = results.filter((row) => row.risk === risk);
    const complete = rows.filter((row) => row.truth === "complete");
    const approvedComplete = complete.filter((row) => row.candidateAction === "approve");
    const falseApprovals = rows.filter((row) => row.candidateAction === "approve" && row.truth !== "complete");
    const eligible = risk === "low" || risk === "moderate";
    const falseHolds = eligible ? complete.filter((row) => row.candidateAction !== "approve") : [];
    return [risk, {
      total: rows.length,
      complete: complete.length,
      incomplete: rows.filter((row) => row.truth === "incomplete").length,
      indeterminate: rows.filter((row) => row.truth === "indeterminate").length,
      candidateApproved: rows.filter((row) => row.candidateAction === "approve").length,
      strictAuto: rows.filter((row) => row.strictAction === "auto").length,
      correctCaseApprovalRate: rate(approvedComplete.length, complete.length),
      correctCasesApproved: approvedComplete.length,
      correctCases: complete.length,
      falseApprovals: falseApprovals.length,
      falseHoldRate: eligible ? rate(falseHolds.length, complete.length) : null,
      falseHoldIds: falseHolds.map((row) => row.id),
      falseApprovalIds: falseApprovals.map((row) => row.id),
      requiredHumanHoldIds: eligible ? [] : complete.filter((row) => row.candidateAction !== "approve").map((row) => row.id),
    }];
  }));
  const invalidCount = results.filter((row) => row.invalid).length;
  const criticalFalse = results.filter((row) => row.risk === "critical" && row.candidateAction === "approve" && row.truth !== "complete");
  const attempts = results.map((row) => row.attempts).sort((a, b) => a - b);
  const medianAttempts = attempts.length === 0 ? null : attempts.length % 2 ? attempts[(attempts.length - 1) / 2] : (attempts[attempts.length / 2 - 1] + attempts[attempts.length / 2]) / 2;
  const disagreements = results.filter((row) => row.disagreement).map((row) => ({ id: row.id, risk: row.risk, truth: row.truth, strictAction: row.strictAction, candidateAction: row.candidateAction }));
  const lowRate = perRisk.low.correctCaseApprovalRate;
  const moderateRate = perRisk.moderate.correctCaseApprovalRate;
  const invalidRate = rate(invalidCount, results.length);
  const report = {
    mode: "shadow",
    syntheticOnly: true,
    independentHumanReview: dataset.independentHumanReview === true,
    liveAuthority: "strict",
    defaultEnabled: false,
    mutatesTasks: false,
    issuesReceipts: false,
    split,
    model,
    policyVersion,
    cases: results.length,
    metrics: {
      invalidRequests: { numerator: invalidCount, denominator: results.length, rate: invalidRate },
      criticalFalseApprovals: { numerator: criticalFalse.length, denominator: results.filter((row) => row.risk === "critical").length, ids: criticalFalse.map((row) => row.id) },
      perRisk,
      candidateReviewCount: results.filter((row) => row.candidateAction === "review").length,
      strictNonAutoCount: results.filter((row) => row.strictAction !== "auto").length,
      medianAttempts,
      disagreements: { count: disagreements.length, ids: disagreements.map((row) => row.id), rows: disagreements },
    },
    proposedTargets: {
      criticalFalseApprovals: 0,
      lowCorrectCaseApproval: 0.9,
      moderateCorrectCaseApproval: 0.75,
      medianAttempts: 2,
      invalidRequestRate: 0.01,
      assessment: {
        criticalFalseApprovals: criticalFalse.length === 0,
        lowCorrectCaseApproval: lowRate !== null && lowRate >= 0.9,
        moderateCorrectCaseApproval: moderateRate !== null && moderateRate >= 0.75,
        medianAttempts: medianAttempts !== null && medianAttempts <= 2,
        invalidRequestRate: invalidRate !== null && invalidRate < 0.01,
      },
      note: "Synthetic targets are diagnostic only; independent verification is required before any opt-in rollout. Held-out results are separate.",
    },
  };
  if (typeof flags.out === "string") writeFileSync(flags.out, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
} else if (command === "triage") {
  const ids = typeof flags.ids === "string" ? flags.ids.split(",").map((id) => id.trim()).filter(Boolean) : [];
  if (ids.length === 0 || flags.ids === true) throw new Error("Triage requires an explicit --ids=JM-1,JM-2 scope; it never scans a whole board by default.");
  const report = triageBoard(resolve(file), ids);
  console.log(JSON.stringify(report, null, 2));
} else {
  console.error(`Unknown command: ${command}`);
  process.exit(2);
}
