#!/usr/bin/env node
// Offline completion-gate research CLI. It never edits tasks, issues receipts,
// changes live enforcement or enables a policy.
import { readFileSync, writeFileSync } from "node:fs";
import { createCompletionLedger, evaluateCandidate, evaluateWithLedger, replayStrictGate } from "../dist/completion.js";

const [command, file] = process.argv.slice(2);
const flags = Object.fromEntries(process.argv.slice(4).filter((arg) => arg.startsWith("--")).map((arg) => {
  const index = arg.indexOf("=");
  return index === -1 ? [arg.slice(2), true] : [arg.slice(2, index), arg.slice(index + 1)];
}));
if (!file) {
  console.error("Usage: completion-gate replay-strict <capture.json> | shadow <dataset.json> [--split=calibration|held-out|all] [--out=report.json]");
  process.exit(2);
}
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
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
} else {
  console.error(`Unknown command: ${command}`);
  process.exit(2);
}
