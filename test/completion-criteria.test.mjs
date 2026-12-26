import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { evaluateCriteria } from "../dist/completion.js";

const d = (text) => createHash("sha256").update(text).digest("hex");
const revision = { head: "a".repeat(40), diffDigest: d("diff") };
const requirements = [{ id: "r1", text: "Popup has a mute button." }, { id: "r2", text: "Mute stops audio." }];
const criteria = [
  { id: "c1", requirementId: "r1", method: "deterministic", status: "pass", evidenceIds: ["e1"] },
  { id: "c2", requirementId: "r2", method: "judgment", status: "pass", evidenceIds: ["e2"] },
];
const evidence = [
  { id: "e1", kind: "test", revision, digest: d("popup") },
  { id: "e2", kind: "artifact", revision, digest: d("audio") },
];
const evaluate = (overrides = {}) => evaluateCriteria({ requirements, criteria, evidence, revision, requiredCriterionIds: ["c1", "c2"], ...overrides });

test("all required criteria pass only with current, valid cited evidence", () => {
  const result = evaluate();
  assert.equal(result.ok, true);
  assert.equal(result.results.length, 2);
  assert.equal(result.results.every((item) => item.status === "pass"), true);
});

test("a green suite missing the requested boundary or contradicting evidence fails the criterion", () => {
  const failed = evaluate({ criteria: [{ ...criteria[0], status: "fail" }, criteria[1]] });
  assert.equal(failed.ok, false);
  assert.ok(failed.issues.some((issue) => issue.code === "criterion_failed"));
  const truncated = evaluate({ evidence: [evidence[0], { ...evidence[1], truncated: true }] });
  assert.equal(truncated.ok, false);
  assert.equal(truncated.results[1].status, "unknown");
  assert.ok(truncated.issues.some((issue) => issue.code === "truncated_evidence"));
});

test("omitted required criteria, unknown IDs, stale proof and invalid responses cannot be approved", () => {
  const omitted = evaluate({ criteria: [criteria[0]] });
  assert.equal(omitted.ok, false);
  assert.ok(omitted.issues.some((issue) => issue.code === "missing_required_criterion"));
  assert.ok(omitted.issues.some((issue) => issue.code === "uncovered_requirement"));
  const stale = evaluate({ evidence: [evidence[0], { ...evidence[1], revision: { ...revision, diffDigest: d("old") } }] });
  assert.equal(stale.ok, false);
  assert.ok(stale.issues.some((issue) => issue.code === "stale_evidence"));
  const invalid = evaluate({ criteria: [criteria[0], { ...criteria[1], status: "invalid" }] });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.issues.some((issue) => issue.code === "invalid_criterion_response"));
  const unknownRequirement = evaluate({ criteria: [{ ...criteria[1], requirementId: "missing" }] });
  assert.equal(unknownRequirement.ok, false);
  assert.ok(unknownRequirement.issues.some((issue) => issue.code === "unknown_requirement"));
  const noEvidence = evaluate({ criteria: [criteria[0], { ...criteria[1], evidenceIds: [] }] });
  assert.equal(noEvidence.ok, false);
  assert.equal(noEvidence.results[1].status, "unknown");
});
