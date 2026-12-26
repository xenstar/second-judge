// Offline completion-gate evaluation primitives. Strict replay mirrors the
// existing secondjudge_gate projection without making a model call.
import { createHash } from "node:crypto";
import {
  claimAction,
  requireCompleteContext,
  resolvePolicyThresholds,
  reviewAction,
  reviewComposite,
  worstAction,
  DEFAULT_COMPOSITE_FLOOR,
  type ClaimVerdict,
  type PolicyAction,
} from "./lib.js";

export type { PolicyAction };

export interface StrictRubric {
  score: number;
  confidence: number | null;
}

export interface StrictReviewInput {
  rubrics: {
    correctness: StrictRubric;
    spec_match: StrictRubric;
    test_gap: StrictRubric;
    blast_radius: StrictRubric;
  };
  safe_to_apply: number | null;
  truncated?: boolean;
}

export interface StrictClaimInput {
  id?: string;
  claim?: string;
  verdict: ClaimVerdict | null;
  confidence: number | null;
  invalid_response?: boolean;
}

export interface StrictGateInput {
  request?: string;
  review: StrictReviewInput;
  claims: StrictClaimInput[];
  truncated?: boolean;
  auto_accept?: number;
  review_at?: number;
  composite_floor?: number;
}

export interface StrictGateResult {
  policy: "strict";
  action: PolicyAction;
  reason_codes: string[];
  review: {
    action: PolicyAction;
    composite: number | null;
    safe_to_apply: number | null;
    status?: "invalid_response";
    reason_codes: string[];
  };
  verification: {
    action: PolicyAction;
    summary: { verified: number; contradicted: number; unsupported: number; needs_review: number; invalid_response: number };
    results: Array<{ id: string; verdict: ClaimVerdict | null; confidence: number | null; action: PolicyAction; status?: "invalid_response" }>;
  };
}

const SCORE_KEYS = ["correctness", "spec_match", "test_gap", "blast_radius"] as const;
const validScore = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 2;
const validConfidence = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1);
const validProbability = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;

/** Reproduce the strict gate's pure review/claim scoring from captured answers. */
export function replayStrictGate(input: StrictGateInput): StrictGateResult {
  const { autoAccept, reviewAt } = resolvePolicyThresholds(input.auto_accept ?? 0.8, input.review_at);
  const compositeFloor = input.composite_floor ?? DEFAULT_COMPOSITE_FLOOR;
  const truncated = input.truncated === true || input.review.truncated === true;
  const reviewReasons: string[] = [];
  const scores = input.review?.rubrics;
  let reviewInvalid = false;
  if (!scores || !SCORE_KEYS.every((key) => {
    const rubric = scores[key];
    return rubric && validScore(rubric.score) && validConfidence(rubric.confidence);
  })) {
    reviewInvalid = true;
  }
  const safeToApply = validProbability(input.review?.safe_to_apply) ? input.review.safe_to_apply as number : null;
  if (safeToApply === null) reviewInvalid = true;
  let reviewCompositeValue: number | null = null;
  let reviewActionValue: PolicyAction = "escalate";
  if (reviewInvalid) {
    reviewReasons.push("invalid_response");
  } else {
    const values = scores as StrictReviewInput["rubrics"];
    reviewCompositeValue = reviewComposite({
      correctness: values.correctness.score,
      specMatch: values.spec_match.score,
      testGap: values.test_gap.score,
      blastRadius: values.blast_radius.score,
    });
    const confidences = SCORE_KEYS.map((key) => values[key].confidence);
    const minConfidence = confidences.some((value) => value === null) ? null : Math.min(...(confidences as number[]));
    reviewActionValue = requireCompleteContext(
      reviewAction({ composite: reviewCompositeValue, safeToApply: safeToApply!, minConfidence, autoAccept, reviewAt, compositeFloor }),
      truncated,
    );
    if (minConfidence === null) reviewReasons.push("unknown_confidence");
    else if (minConfidence < reviewAt) reviewReasons.push("confidence_below_review");
    if (safeToApply! < reviewAt) reviewReasons.push("safe_to_apply_below_review");
    if (reviewActionValue !== "escalate") {
      if (minConfidence !== null && minConfidence < autoAccept) reviewReasons.push("confidence_below_auto_accept");
      if (safeToApply! < autoAccept) reviewReasons.push("safe_to_apply_below_auto_accept");
      if (reviewCompositeValue < compositeFloor) reviewReasons.push("composite_below_floor");
    }
    if (truncated) reviewReasons.push("incomplete_context");
    if (reviewActionValue === "auto") reviewReasons.push("accepted");
  }

  const results = (input.claims ?? []).map((claim, index) => {
    const id = claim.id ?? `claim_${index}`;
    const invalid =
      claim.invalid_response === true ||
      claim.verdict === null ||
      !["verified", "contradicted", "unsupported"].includes(claim.verdict) ||
      !validConfidence(claim.confidence);
    if (invalid) {
      return { id, verdict: null, confidence: null, action: "escalate" as const, status: "invalid_response" as const };
    }
    return {
      id,
      verdict: claim.verdict,
      confidence: claim.confidence,
      action: requireCompleteContext(claimAction(claim.verdict as ClaimVerdict, claim.confidence, autoAccept, reviewAt), truncated),
    };
  });
  // The real gate requires at least one claim; an empty capture is malformed input.
  if (results.length === 0) {
    return {
      policy: "strict",
      action: "escalate",
      reason_codes: ["invalid_response"],
      review: { action: reviewActionValue, composite: reviewCompositeValue, safe_to_apply: safeToApply, reason_codes: reviewReasons, ...(reviewInvalid ? { status: "invalid_response" as const } : {}) },
      verification: { action: "escalate", summary: { verified: 0, contradicted: 0, unsupported: 0, needs_review: 0, invalid_response: 0 }, results: [] },
    };
  }
  const verificationAction = worstAction(results.map((result) => result.action));
  const summary = {
    verified: results.filter((result) => result.verdict === "verified").length,
    contradicted: results.filter((result) => result.verdict === "contradicted").length,
    unsupported: results.filter((result) => result.verdict === "unsupported").length,
    needs_review: results.filter((result) => result.action !== "auto").length,
    invalid_response: results.filter((result) => result.status === "invalid_response").length,
  };
  const action = worstAction([reviewActionValue, verificationAction]);
  const reasons: string[] = [];
  if (truncated) reasons.push("incomplete_context");
  if (reviewInvalid || summary.invalid_response > 0) reasons.push("invalid_response");
  for (const code of reviewReasons) {
    if (!["invalid_response", "incomplete_context", "accepted"].includes(code)) reasons.push(code);
  }
  if (reviewActionValue === "escalate") reasons.push("review_escalated");
  if (reviewActionValue === "review") reasons.push("review_required");
  if (summary.contradicted > 0) reasons.push("claims_contradicted");
  if (summary.unsupported > 0) reasons.push("claims_unsupported");
  if (results.some((result) => result.status !== "invalid_response" && (result.confidence ?? -1) < reviewAt)) reasons.push("claim_confidence_low");
  if (results.some((result) => result.status !== "invalid_response" && (result.confidence ?? -1) >= reviewAt && (result.confidence ?? -1) < autoAccept)) reasons.push("claim_confidence_below_auto_accept");
  if (action === "auto") reasons.push("accepted");
  return {
    policy: "strict",
    action,
    reason_codes: reasons,
    review: {
      action: reviewActionValue,
      composite: reviewCompositeValue,
      safe_to_apply: safeToApply,
      reason_codes: reviewReasons,
      ...(reviewInvalid ? { status: "invalid_response" as const } : {}),
    },
    verification: { action: verificationAction, summary, results },
  };
}
export interface CompletionRevision {
  /** Exact Git commit revision. */
  head: string;
  /** Optional tree identity for the reviewed checkout. */
  tree?: string;
  /** Digest of the reviewed working-tree diff, including uncommitted changes. */
  diffDigest: string;
}

export interface TestCounts {
  tests?: number;
  passed?: number;
  failed?: number;
  skipped?: number;
}

export interface CompletionCheck {
  id: string;
  name?: string;
  command: string[];
  required?: boolean;
  applicable?: boolean;
  applicabilityReason?: string;
  skipped?: boolean;
  exitCode: number | null;
  /** Only results captured by the trusted runner are accepted, never self-report. */
  provenance: "trusted-runner" | "self-report" | string;
  /** Exact code revision the runner executed against. */
  revision: CompletionRevision;
  resultDigest?: string;
  testCounts?: TestCounts;
}

export interface CheckIssue {
  checkId: string;
  code: string;
  message: string;
}

export interface BoundCheck {
  id: string;
  name?: string;
  command: string[];
  status: "passed" | "not_applicable";
  revision: CompletionRevision;
  exitCode: number | null;
  resultDigest?: string;
  testCounts?: TestCounts;
}

const digestPattern = /^[a-f0-9]{64}$/i;

export function sameRevision(a: Partial<CompletionRevision> | undefined, b: Partial<CompletionRevision> | undefined): boolean {
  return !!a && !!b && typeof a.head === "string" && a.head.length > 0 && a.head === b.head &&
    typeof a.diffDigest === "string" && a.diffDigest.length > 0 && a.diffDigest === b.diffDigest &&
    (a.tree ?? null) === (b.tree ?? null);
}

/**
 * Bind trusted project-required checks to one exact reviewed revision.
 * Output deliberately omits stdout/stderr; only compact status and digests survive.
 */
export function bindRequiredChecks(input: {
  checks: CompletionCheck[];
  requiredCheckIds: string[];
  revision: CompletionRevision;
  allowInapplicable?: string[];
}): { ok: boolean; bound: BoundCheck[]; issues: CheckIssue[] } {
  const ids = [...new Set(input.requiredCheckIds)];
  const allowedInapplicable = new Set(input.allowInapplicable ?? []);
  const issues: CheckIssue[] = [];
  const bound: BoundCheck[] = [];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const check of input.checks) {
    if (seen.has(check.id)) duplicates.add(check.id);
    seen.add(check.id);
  }
  for (const id of duplicates) issues.push({ checkId: id, code: "duplicate_check", message: "More than one result exists for this check id." });
  for (const id of ids) {
    const matches = input.checks.filter((check) => check.id === id);
    if (matches.length === 0) {
      issues.push({ checkId: id, code: "missing_required_check", message: "A project-required check has no captured result." });
      continue;
    }
    const check = matches[0];
    const fail = (code: string, message: string) => issues.push({ checkId: id, code, message });
    if (check.provenance !== "trusted-runner") fail("untrusted_check", "Only results from the trusted runner are accepted.");
    if (!Array.isArray(check.command) || check.command.length === 0 || !check.command.every((part) => typeof part === "string" && part.length > 0)) {
      fail("missing_execution", "The captured result has no executable command.");
    }
    if (!sameRevision(check.revision, input.revision)) fail("stale_check", "The check ran against a different code revision or dirty diff.");
    if (check.applicable === false) {
      if (!allowedInapplicable.has(id)) fail("inapplicable_required_check", "Project rules do not allow this required check to be skipped as inapplicable.");
      else if (!check.applicabilityReason?.trim()) fail("missing_applicability_reason", "An inapplicable check needs an explicit reason.");
      else {
        bound.push({ id, name: check.name, command: check.command, status: "not_applicable", revision: input.revision, exitCode: check.exitCode });
        continue;
      }
    } else {
      if (check.skipped === true) fail("skipped_check", "A required check cannot be marked skipped.");
      if (check.exitCode === null || !Number.isInteger(check.exitCode)) fail("missing_exit_status", "The check has no integer exit status.");
      else if (check.exitCode !== 0) fail("failed_check", "The required check exited unsuccessfully.");
    }
    if (typeof check.resultDigest !== "string" || !digestPattern.test(check.resultDigest)) {
      fail("missing_result_digest", "The trusted result is missing a SHA-256 artifact digest.");
    }
    if (check.testCounts) {
      for (const value of Object.values(check.testCounts)) {
        if (value !== undefined && (typeof value !== "number" || !Number.isInteger(value) || value < 0)) fail("invalid_test_counts", "Test counts must be non-negative integers.");
      }
      const counts = check.testCounts;
      if (counts.failed !== undefined && counts.failed !== 0) fail("failed_tests", "The captured test counts report failures.");
      if (counts.tests !== undefined && counts.passed !== undefined && counts.passed > counts.tests) fail("invalid_test_counts", "Passed tests cannot exceed total tests.");
    }
    if (!issues.some((issue) => issue.checkId === id)) {
      bound.push({ id, name: check.name, command: check.command, status: "passed", revision: input.revision, exitCode: check.exitCode, resultDigest: check.resultDigest, testCounts: check.testCounts });
    }
  }
  return { ok: issues.length === 0 && ids.length > 0, bound, issues };
}
export interface CompletionRequirement {
  id: string;
  text?: string;
}

export interface CompletionEvidence {
  id: string;
  kind: "test" | "artifact" | "diff" | "document" | "unknown";
  revision: CompletionRevision;
  digest?: string;
  /** Only compact sanitized excerpts are passed here; never raw secrets. */
  text?: string;
  truncated?: boolean;
  invalid?: boolean;
}

export interface CompletionCriterion {
  id: string;
  requirementId: string;
  text?: string;
  required?: boolean;
  method: "deterministic" | "judgment";
  status: "pass" | "fail" | "not_applicable" | "unknown" | "invalid";
  evidenceIds: string[];
  applicabilityReason?: string;
}

export interface CriterionResult {
  id: string;
  requirementId?: string;
  status: "pass" | "fail" | "unknown" | "not_applicable";
  evidenceIds: string[];
  reason: string;
}

export interface CriterionIssue {
  criterionId: string;
  code: string;
  message: string;
}

/** Verify every required criterion against current, non-truncated evidence. */
export function evaluateCriteria(input: {
  requirements: CompletionRequirement[];
  criteria: CompletionCriterion[];
  evidence: CompletionEvidence[];
  revision: CompletionRevision;
  requiredCriterionIds?: string[];
  allowInapplicable?: string[];
}): { ok: boolean; results: CriterionResult[]; issues: CriterionIssue[] } {
  const requirementIds = new Set(input.requirements.map((item) => item.id));
  const evidenceById = new Map(input.evidence.map((item) => [item.id, item]));
  const requiredIds = new Set(input.requiredCriterionIds ?? input.criteria.filter((item) => item.required !== false).map((item) => item.id));
  const allowedInapplicable = new Set(input.allowInapplicable ?? []);
  const issues: CriterionIssue[] = [];
  const results: CriterionResult[] = [];
  const seen = new Set<string>();
  const issue = (criterionId: string, code: string, message: string) => issues.push({ criterionId, code, message });

  for (const criterion of input.criteria) {
    if (seen.has(criterion.id)) issue(criterion.id, "duplicate_criterion", "More than one result exists for this criterion id.");
    seen.add(criterion.id);
  }
  for (const id of requiredIds) {
    if (!input.criteria.some((item) => item.id === id)) issue(id, "missing_required_criterion", "A required acceptance criterion has no result.");
  }
  for (const requirement of input.requirements) {
    if (!input.criteria.some((item) => item.requirementId === requirement.id)) {
      issue(requirement.id, "uncovered_requirement", "No criterion is mapped to this requirement.");
    }
  }
  for (const criterion of input.criteria) {
    if (!requirementIds.has(criterion.requirementId)) issue(criterion.id, "unknown_requirement", "The criterion maps to an unknown requirement.");
    if (criterion.status === "invalid") issue(criterion.id, "invalid_criterion_response", "The criterion result is malformed.");
    if (!Array.isArray(criterion.evidenceIds) || criterion.evidenceIds.length === 0) {
      issue(criterion.id, "missing_evidence_reference", "The criterion cites no evidence.");
    }
    const cited: CompletionEvidence[] = [];
    for (const evidenceId of criterion.evidenceIds ?? []) {
      const item = evidenceById.get(evidenceId);
      if (!item) { issue(criterion.id, "unknown_evidence", "The cited evidence does not exist."); continue; }
      if (item.invalid === true) issue(criterion.id, "invalid_evidence", "The cited evidence is malformed.");
      if (!sameRevision(item.revision, input.revision)) issue(criterion.id, "stale_evidence", "The cited evidence belongs to a different revision.");
      if (item.truncated === true) issue(criterion.id, "truncated_evidence", "The cited evidence is incomplete.");
      cited.push(item);
    }
    let status: CriterionResult["status"] = criterion.status === "not_applicable" ? "not_applicable" : criterion.status === "pass" ? "pass" : criterion.status === "fail" ? "fail" : "unknown";
    if (status === "not_applicable") {
      if (!requiredIds.has(criterion.id)) { /* optional criteria may be inapplicable */ }
      else if (!allowedInapplicable.has(criterion.id)) { issue(criterion.id, "inapplicable_required_criterion", "Trusted rules do not permit this required criterion to be inapplicable."); status = "unknown"; }
      else if (!criterion.applicabilityReason?.trim()) { issue(criterion.id, "missing_applicability_reason", "An inapplicable criterion needs an explicit reason."); status = "unknown"; }
    }
    if (requiredIds.has(criterion.id) && status !== "pass" && status !== "not_applicable") {
      if (status === "fail") issue(criterion.id, "criterion_failed", "A required acceptance criterion failed.");
      else issue(criterion.id, "criterion_unverified", "A required acceptance criterion is unverified.");
    }
    if (status === "pass" && cited.length === 0) status = "unknown";
    if (status === "pass" && cited.some((item) => item.truncated || item.invalid || !sameRevision(item.revision, input.revision))) status = "unknown";
    results.push({ id: criterion.id, requirementId: criterion.requirementId, status, evidenceIds: [...criterion.evidenceIds ?? []], reason: status === "pass" ? "Supported by current cited evidence." : status === "fail" ? "The criterion failed." : status === "not_applicable" ? "Permitted inapplicability with reason." : "Evidence is missing, stale or does not establish the criterion." });
  }
  if (input.requirements.length === 0) issue("requirements", "missing_requirements", "At least one requirement is required.");
  if (requiredIds.size === 0) issue("criteria", "missing_required_criteria", "Trusted rules must identify at least one required criterion.");
  return { ok: issues.length === 0 && results.some((item) => item.status === "pass" || item.status === "not_applicable"), results, issues };
}
export type RiskLevel = "low" | "moderate" | "high" | "critical";

export interface ChangedFile {
  path: string;
  previousPath?: string;
  changeType: "add" | "modify" | "rename" | "delete" | "unknown";
}

export interface RiskReason {
  source: string;
  level: RiskLevel;
  rule: string;
}

export interface RiskAssessment {
  risk: RiskLevel;
  reasons: RiskReason[];
  unknownScope: boolean;
  /** Completion of a task never grants permission for privileged or production actions. */
  taskCompletionOnly: true;
  privilegedAuthorizationRequired: boolean;
}

const RISK_ORDER: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, critical: 3 };
const higher = (a: RiskLevel, b: RiskLevel): RiskLevel => RISK_ORDER[a] >= RISK_ORDER[b] ? a : b;
const normalPath = (value: string): string | null => {
  const raw = value.trim().replaceAll("\\", "/");
  if (!raw || raw.includes("\0") || raw.startsWith("/") || /^[A-Za-z]:/.test(raw)) return null;
  const normalized = raw.replace(/^\.\//, "").replace(/\/{2,}/g, "/");
  if (normalized.split("/").some((part) => part === "..")) return null;
  return normalized.toLowerCase();
};

/** Classify risk from changed paths, change types and operations; ignores caller risk labels. */
export function classifyRisk(input: {
  changedFiles: ChangedFile[];
  operations?: string[];
  scope?: "known" | "unknown";
  /** Present only so callers can see it is deliberately ignored. */
  declaredRisk?: RiskLevel;
}): RiskAssessment {
  const reasons: RiskReason[] = [];
  const add = (source: string, level: RiskLevel, rule: string) => reasons.push({ source, level, rule });
  let risk: RiskLevel = "low";
  let unknownScope = input.scope === "unknown";
  if (!Array.isArray(input.changedFiles) || input.changedFiles.length === 0) {
    unknownScope = true;
    add("scope", "high", "no changed-file list was supplied");
  }
  for (const [index, file] of (input.changedFiles ?? []).entries()) {
    for (const value of [file.path, file.previousPath].filter((item): item is string => typeof item === "string")) {
      const path = normalPath(value);
      if (path === null) {
        unknownScope = true;
        add(`file:${index}`, "high", "path is absolute, malformed or escapes the repository");
        continue;
      }
      if (/(^|\/)(auth|authentication|session|oauth|login|password|permissions?|security)(\/|\.|$)/.test(path) ||
          /(^|\/)(payment|billing|checkout|stripe)(\/|\.|$)/.test(path) ||
          /(^|\/)(migrations?|schema\/migrations?)(\/|\.|$)/.test(path) ||
          /(^|\/)(infra|infrastructure|terraform|k8s|deploy|deployment)(\/|\.|$)/.test(path)) {
        add(`file:${index}`, "high", "sensitive path rule");
      }
      if (/(^|\/)(locales?|translations?|i18n)(\/|\.|$)/.test(path) || /\.(md|txt)$/.test(path) || /^readme(\.|$)/.test(path)) {
        add(`file:${index}`, "low", "documentation or localization path");
      } else if (/(^|\/)(src|app|lib|packages|plugins|scripts)(\/|\.|$)/.test(path) || /\.(ts|tsx|js|jsx|py|go|rs|java|cs|cpp|c|rb|php|sql)$/.test(path)) {
        add(`file:${index}`, "moderate", "application code path");
      } else if (/(^|\/)(.github|ci|docker|compose|package\.json|pnpm-lock\.yaml|package-lock\.json)/.test(path)) {
        add(`file:${index}`, "high", "build, dependency or delivery configuration");
      } else {
        add(`file:${index}`, "moderate", "unclassified file path");
      }
    }
    if (file.changeType === "delete") add(`file:${index}`, "high", "file deletion");
    else if (file.changeType === "rename") add(`file:${index}`, "moderate", "file rename");
    else if (file.changeType === "unknown") { unknownScope = true; add(`file:${index}`, "high", "unknown change type"); }
  }
  const ops = input.operations ?? [];
  if (ops.length === 0) add("operations", "moderate", "no operation list was supplied");
  const criticalOps = /^(deploy[_-]?production|production|publish|release|destroy|drop[_-]?database|force[_-]?push|rotate[_-]?credentials|irreversible|financial[_-]?charge)$/i;
  const highOps = /^(deploy|migration|migrate|delete|permissions?|auth|secrets?|payment|billing|infrastructure|privileged)$/i;
  const neutralOps = /^(edit|modify|write|read|test|format|analy[sz]e|rename)$/i;
  for (const op of ops) {
    if (criticalOps.test(op)) add(`operation:${op}`, "critical", "irreversible or production operation");
    else if (highOps.test(op)) add(`operation:${op}`, "high", "privileged or sensitive operation");
    else if (!neutralOps.test(op)) add(`operation:${op}`, "high", "unrecognized operation fails closed");
  }
  for (const reason of reasons) risk = higher(risk, reason.level);
  if (unknownScope) risk = higher(risk, "high");
  return { risk, reasons, unknownScope, taskCompletionOnly: true, privilegedAuthorizationRequired: risk === "high" || risk === "critical" };
}
export interface CompletionFinding {
  id: string;
  severity: "blocking" | "advisory" | string;
  material?: boolean;
  code: string;
  requirementId?: string;
  message?: string;
}

export interface CandidateJudgment {
  review?: {
    status: "pass" | "changes_requested" | "unresolved" | "invalid" | string;
    confidence?: number | null;
    blockers?: string[];
    materialConcerns?: string[];
  };
  /** Required for high/critical task completion; never grants deployment permission. */
  strict?: { status: "approved" | "changes_requested" | "unresolved" | "invalid" | string };
  authorization?: {
    humanApproved?: boolean;
    revisionDigest?: string;
    scope?: "task_completion" | string;
  };
}

export interface CompletionCaseInput {
  id?: string;
  taskId?: string;
  request?: string;
  revision: CompletionRevision;
  requirements: CompletionRequirement[];
  criteria: CompletionCriterion[];
  evidence: CompletionEvidence[];
  changedFiles: ChangedFile[];
  operations?: string[];
  scope?: "known" | "unknown";
  declaredRisk?: RiskLevel;
  checks: CompletionCheck[];
  findings?: CompletionFinding[];
  judgment?: CandidateJudgment;
}

export interface ProjectRules {
  requiredCheckIds: string[];
  requiredCriterionIds: string[];
  allowInapplicableChecks?: string[];
  allowInapplicableCriteria?: string[];
}

export interface CandidateDecision {
  policy: "candidate";
  policyVersion: "completion-candidate-v1";
  action: "approve" | "review" | "block";
  risk: RiskLevel;
  taskCompletionOnly: true;
  privilegedAuthorizationRequired: boolean;
  reasons: string[];
  blockingFindings: CompletionFinding[];
  advisoryFindings: CompletionFinding[];
  checks: ReturnType<typeof bindRequiredChecks>;
  criteria: ReturnType<typeof evaluateCriteria>;
  riskAssessment: RiskAssessment;
  blocker?: LedgerBlocker;
}

/**
 * Pure candidate policy. It makes no model calls, writes nothing and never grants
 * privileged permission. Strict enforcement remains the live default.
 */
export function evaluateCandidate(input: CompletionCaseInput, rules: ProjectRules): CandidateDecision {
  const riskAssessment = classifyRisk({
    changedFiles: input.changedFiles,
    operations: input.operations,
    scope: input.scope,
    declaredRisk: input.declaredRisk,
  });
  const checks = bindRequiredChecks({
    checks: input.checks ?? [],
    requiredCheckIds: rules.requiredCheckIds ?? [],
    revision: input.revision,
    allowInapplicable: rules.allowInapplicableChecks,
  });
  const criteria = evaluateCriteria({
    requirements: input.requirements ?? [],
    criteria: input.criteria ?? [],
    evidence: input.evidence ?? [],
    revision: input.revision,
    requiredCriterionIds: rules.requiredCriterionIds ?? [],
    allowInapplicable: rules.allowInapplicableCriteria,
  });
  const findings = Array.isArray(input.findings) ? input.findings : [];
  const blockingFindings = findings.filter((item) =>
    item.material === true || item.severity === "blocking" || !["blocking", "advisory"].includes(item.severity));
  const advisoryFindings = findings.filter((item) =>
    !blockingFindings.includes(item) && item.severity === "advisory" && item.material === false);
  const blockers: string[] = [];
  const reasons: string[] = [];
  const block = (code: string, message: string) => { blockers.push(code); reasons.push(message); };
  const review = (code: string, message: string) => reasons.push(message);
  if (checks.issues.length > 0) block("required_checks_failed", "Required checks are missing, stale, untrusted, failed or malformed.");
  if (criteria.issues.length > 0) block("required_criteria_failed", "Required acceptance criteria are missing, failed, unverified or malformed.");
  if (blockingFindings.length > 0) block("blocking_finding", "A material blocking finding remains unresolved.");
  if (findings.some((item) => !blockingFindings.includes(item) && !advisoryFindings.includes(item))) block("invalid_finding", "A finding has an unrecognized shape or severity.");
  const judgment = input.judgment ?? {};
  const judgeReview = judgment.review;
  if (judgeReview?.status === "changes_requested") block("review_changes_requested", "The focused review requested changes.");
  if (judgeReview?.status === "invalid") block("invalid_review_response", "The focused review response is malformed.");
  const reviewerBlockers = [...(judgeReview?.blockers ?? []), ...(judgeReview?.materialConcerns ?? [])].filter((entry) => typeof entry === "string" && entry.trim().length > 0);
  if (reviewerBlockers.length > 0) block("review_material_concern", "The focused review reports an unresolved material concern.");
  if (blockers.length > 0) {
    return { policy: "candidate", policyVersion: "completion-candidate-v1", action: "block", risk: riskAssessment.risk, taskCompletionOnly: true, privilegedAuthorizationRequired: riskAssessment.privilegedAuthorizationRequired, reasons, blockingFindings, advisoryFindings, checks, criteria, riskAssessment };
  }
  if (riskAssessment.risk === "low" || riskAssessment.risk === "moderate") {
    const validConfidence = judgeReview?.confidence === undefined || judgeReview?.confidence === null ||
      (typeof judgeReview.confidence === "number" && Number.isFinite(judgeReview.confidence) && judgeReview.confidence >= 0 && judgeReview.confidence <= 1);
    if (!validConfidence) { review("invalid_review_confidence", "Review confidence is outside 0..1; route to review."); }
    else if (riskAssessment.risk === "moderate") {
      if (judgeReview?.status === "pass") reasons.push("moderate_risk_focused_review_passed");
      else review("focused_review_required", "Moderate risk needs a completed focused review with no material concerns.");
    } else if (judgeReview?.status && judgeReview.status !== "pass") {
      if (judgeReview.status === "unresolved") review("review_unresolved", "The review is unresolved.");
      else review("review_required", "The review status is not a pass.");
    }
  } else {
    const strict = judgment.strict;
    const auth = judgment.authorization;
    if (strict?.status === "changes_requested") block("strict_review_changes_requested", "Strict review requested changes.");
    if (strict?.status === "invalid") block("invalid_strict_review", "Strict review is malformed.");
    if (strict?.status !== "approved") review("strict_review_required", "High or critical risk requires an approved strict review.");
    if (auth?.humanApproved !== true) review("human_authorization_required", "This risk level requires explicit human authorization for task completion.");
    else if (auth.revisionDigest !== input.revision.diffDigest) review("stale_authorization", "Human authorization is for a different reviewed change.");
    else if (auth.scope !== undefined && auth.scope !== "task_completion") review("authorization_scope_mismatch", "Authorization is not scoped to task completion.");
  }
  const action = blockers.length > 0 ? "block" : reasons.some((reason) => reason.includes("required") || reason.includes("unresolved") || reason.includes("malformed") || reason.includes("outside") || reason.includes("different") || reason.includes("not a pass")) ? "review" : (!reasons.length || reasons.every((reason) => reason.endsWith("_passed")) ? "approve" : "review");
  return { policy: "candidate", policyVersion: "completion-candidate-v1", action, risk: riskAssessment.risk, taskCompletionOnly: true, privilegedAuthorizationRequired: riskAssessment.privilegedAuthorizationRequired, reasons: reasons.length ? reasons : ["all_required_evidence_passed"], blockingFindings, advisoryFindings, checks, criteria, riskAssessment };
}
export interface LedgerContext {
  model: string;
  policyVersion?: string;
}

export interface LedgerBlocker {
  code: "evaluation_limit_reached";
  attempts: number;
  codes: string[];
  message: string;
  nextAction: string;
}

export interface LedgerEntry {
  fingerprint: string;
  taskKey: string;
  decision: CandidateDecision;
  blocker?: LedgerBlocker;
}

export interface CompletionLedger {
  version: 1;
  entries: Record<string, LedgerEntry>;
  tasks: Record<string, { unresolvedAttempts: number }>;
}

export function createCompletionLedger(): CompletionLedger {
  return { version: 1, entries: {}, tasks: {} };
}

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");
const sortedUnique = (values: string[] | undefined): string[] => [...new Set(values ?? [])].sort();
const stable = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, stable(item)]));
  }
  return value;
};
const stableJson = (value: unknown): string => JSON.stringify(stable(value));

/**
 * Fingerprint only substantive inputs. Prose changes, confidence-only rerolls
 * and advisory wording cannot create a fresh review attempt.
 */
export function completionFingerprint(input: CompletionCaseInput, rules: ProjectRules, context: LedgerContext): string {
  if (!context.model?.trim()) throw new Error("A model identifier is required to scope a completion evaluation.");
  const policyVersion = context.policyVersion ?? "completion-candidate-v1";
  const substantive = {
    taskId: input.taskId ?? input.id ?? null,
    model: context.model,
    policyVersion,
    revision: { head: input.revision?.head, tree: input.revision?.tree, diffDigest: input.revision?.diffDigest },
    changedFiles: [...(input.changedFiles ?? [])].map((file) => ({ path: file.path, previousPath: file.previousPath ?? null, changeType: file.changeType })).sort((a, b) => (a.path + a.changeType).localeCompare(b.path + b.changeType)),
    operations: sortedUnique(input.operations),
    scope: input.scope ?? "known",
    requirements: sortedUnique((input.requirements ?? []).map((item) => item.id)),
    criteria: (input.criteria ?? []).map((item) => ({ id: item.id, requirementId: item.requirementId, method: item.method, evidenceIds: sortedUnique(item.evidenceIds) })).sort((a, b) => a.id.localeCompare(b.id)),
    evidence: (input.evidence ?? []).map((item) => ({ id: item.id, kind: item.kind, revision: item.revision, digest: item.digest ?? null, truncated: item.truncated === true, invalid: item.invalid === true })).sort((a, b) => a.id.localeCompare(b.id)),
    checks: (input.checks ?? []).map((item) => ({ id: item.id, provenance: item.provenance, exitCode: item.exitCode, skipped: item.skipped === true, applicable: item.applicable !== false, revision: item.revision, resultDigest: item.resultDigest ?? null, testCounts: item.testCounts ?? null })).sort((a, b) => a.id.localeCompare(b.id)),
    rules: {
      requiredCheckIds: sortedUnique(rules.requiredCheckIds),
      requiredCriterionIds: sortedUnique(rules.requiredCriterionIds),
      allowInapplicableChecks: sortedUnique(rules.allowInapplicableChecks),
      allowInapplicableCriteria: sortedUnique(rules.allowInapplicableCriteria),
    },
    authorization: input.judgment?.authorization ? {
      humanApproved: input.judgment.authorization.humanApproved === true,
      revisionDigest: input.judgment.authorization.revisionDigest ?? null,
      scope: input.judgment.authorization.scope ?? null,
    } : null,
  };
  return sha256(stableJson(substantive));
}

/** Public wrapper so a trusted runner can inspect the task-scoped retry counter without mutating it. */
export function completionTaskKey(input: CompletionCaseInput, rules: ProjectRules, context: LedgerContext): string {
  return taskScopeKey(input, rules, context);
}

function taskScopeKey(input: CompletionCaseInput, rules: ProjectRules, context: LedgerContext): string {
  const policyVersion = context.policyVersion ?? "completion-candidate-v1";
  return sha256(stableJson({
    taskId: input.taskId ?? input.id ?? null,
    model: context.model,
    policyVersion,
    // The unresolved-attempt counter follows the task until a genuine approval,
    // so changing code slightly cannot silently reset the retry budget.
    rules: { requiredCheckIds: sortedUnique(rules.requiredCheckIds), requiredCriterionIds: sortedUnique(rules.requiredCriterionIds) },
  }));
}

function makeBlocker(decision: CandidateDecision, attempts: number): LedgerBlocker {
  const codes = [
    ...decision.checks.issues.map((issue) => issue.code),
    ...decision.criteria.issues.map((issue) => issue.code),
    ...decision.blockingFindings.map((finding) => finding.code),
  ];
  return {
    code: "evaluation_limit_reached",
    attempts,
    codes: sortedUnique(codes),
    message: `Three substantive evaluations left this change unresolved: ${decision.reasons.join(" ")}`,
    nextAction: "Address the identified failed check, missing/stale evidence or material finding, then submit a changed diff with new evidence. Otherwise request human review. Do not resubmit unchanged work.",
  };
}

/** Reuse identical results and stop unresolved work after three substantive attempts. */
export function evaluateWithLedger(
  input: CompletionCaseInput,
  rules: ProjectRules,
  context: LedgerContext & { ledger?: CompletionLedger; evaluate?: (input: CompletionCaseInput, rules: ProjectRules) => CandidateDecision },
): { decision: CandidateDecision; reused: boolean; attempts: number; exhausted: boolean; fingerprint: string; taskKey: string; blocker?: LedgerBlocker; ledger: CompletionLedger } {
  const ledger: CompletionLedger = context.ledger ? structuredClone(context.ledger) : createCompletionLedger();
  const fingerprint = completionFingerprint(input, rules, context);
  const taskKey = taskScopeKey(input, rules, context);
  const existing = ledger.entries[fingerprint];
  if (existing) {
    return { decision: existing.decision, reused: true, attempts: ledger.tasks[taskKey]?.unresolvedAttempts ?? 0, exhausted: !!existing.blocker, fingerprint, taskKey, ...(existing.blocker ? { blocker: existing.blocker } : {}), ledger };
  }
  const priorAttempts = ledger.tasks[taskKey]?.unresolvedAttempts ?? 0;
  if (priorAttempts >= 3) {
    const decision = { ...(Object.values(ledger.entries).find((entry) => entry.taskKey === taskKey)?.decision ?? {}) } as CandidateDecision;
    const blocker = makeBlocker(decision, priorAttempts);
    return { decision: { ...decision, action: "block", reasons: [blocker.message, blocker.nextAction] }, reused: false, attempts: priorAttempts, exhausted: true, fingerprint, taskKey, blocker, ledger };
  }
  const evaluate = context.evaluate ?? evaluateCandidate;
  let decision = evaluate(input, rules);
  let attempts = priorAttempts;
  let blocker: LedgerBlocker | undefined;
  if (decision.action === "approve") {
    attempts = 0;
  } else {
    attempts += 1;
    if (attempts >= 3) {
      blocker = makeBlocker(decision, attempts);
      decision = { ...decision, action: "block", reasons: [blocker.message, blocker.nextAction], blocker };
    }
  }
  ledger.tasks[taskKey] = { unresolvedAttempts: attempts };
  ledger.entries[fingerprint] = { fingerprint, taskKey, decision, ...(blocker ? { blocker } : {}) };
  return { decision, reused: false, attempts, exhausted: !!blocker, fingerprint, taskKey, ...(blocker ? { blocker } : {}), ledger };
}





