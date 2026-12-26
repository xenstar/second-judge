// Offline completion-gate evaluation primitives. Strict replay mirrors the
// existing secondjudge_gate projection without making a model call.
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
