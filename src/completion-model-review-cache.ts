import { z } from "zod";

// Cached model-review reports are stored in the local runner ledger. Validate
// every field and nested entry before trusting a cached report; malformed data
// is treated as missing model-review detail without invalidating the decision.
const storedFocusedReviewSchema = z.object({
  enabled: z.boolean(),
  requested: z.boolean(),
  status: z.enum(["pass", "changes_requested", "unresolved", "invalid", "not_run"]),
  confidence: z.number().nullable(),
  scores: z.object({
    correctness: z.number().nullable(),
    spec_match: z.number().nullable(),
    test_gap: z.number().nullable(),
    confidence: z.number().nullable(),
  }).nullable(),
  blockers: z.array(z.string()),
});

const storedSemanticCriterionSchema = z.object({
  criterion_id: z.string(),
  verdict: z.enum(["pass", "fail", "unresolved", "invalid", "not_run"]),
  confidence: z.number().nullable(),
  reason: z.string(),
});

export const storedModelReviewSchema = z.object({
  enabled: z.boolean(),
  model: z.string().nullable(),
  performed: z.boolean(),
  cached: z.boolean(),
  min_confidence: z.number(),
  focused_review: storedFocusedReviewSchema,
  semantic_criteria: z.array(storedSemanticCriterionSchema),
  unavailable_reason: z.string().optional(),
});

export function parseStoredModelReview(value: unknown) {
  const parsed = storedModelReviewSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
