import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { bindRequiredChecks } from "../dist/completion.js";

const d = (text) => createHash("sha256").update(text).digest("hex");
const revision = { head: "a".repeat(40), tree: "b".repeat(40), diffDigest: d("patch-v1") };
const check = (overrides = {}) => ({ id: "tests", name: "unit tests", command: ["npm", "test"], provenance: "trusted-runner", exitCode: 0, revision, resultDigest: d("result"), testCounts: { tests: 8, passed: 8, failed: 0, skipped: 0 }, ...overrides });
const bind = (checks, extra = {}) => bindRequiredChecks({ checks, requiredCheckIds: ["tests"], revision, ...extra });

test("a clean trusted result binds to the exact revision without retaining output", () => {
  const result = bind([check({ stdout: "SECRET_TOKEN=do-not-leak" })]);
  assert.equal(result.ok, true);
  assert.equal(result.bound[0].status, "passed");
  assert.equal(JSON.stringify(result).includes("SECRET_TOKEN"), false);
  assert.equal("stdout" in result.bound[0], false);
});

test("stale, self-reported, failed, skipped and digest-less checks are rejected", () => {
  assert.ok(bind([check({ revision: { ...revision, diffDigest: d("dirty-v2") } })]).issues.some((issue) => issue.code === "stale_check"));
  assert.ok(bind([check({ revision: { ...revision, head: "c".repeat(40) } })]).issues.some((issue) => issue.code === "stale_check"));
  assert.ok(bind([check({ provenance: "self-report" })]).issues.some((issue) => issue.code === "untrusted_check"));
  assert.ok(bind([check({ exitCode: 1 })]).issues.some((issue) => issue.code === "failed_check"));
  assert.ok(bind([check({ skipped: true })]).issues.some((issue) => issue.code === "skipped_check"));
  assert.ok(bind([check({ resultDigest: undefined })]).issues.some((issue) => issue.code === "missing_result_digest"));
  assert.ok(bind([check({ testCounts: { tests: 8, passed: 8, failed: 2 } })]).issues.some((issue) => issue.code === "failed_tests"));
});

test("missing and duplicate required checks fail closed; only permitted inapplicability is accepted", () => {
  assert.ok(bind([]).issues.some((issue) => issue.code === "missing_required_check"));
  assert.ok(bind([check(), check()]).issues.some((issue) => issue.code === "duplicate_check"));
  const inapplicable = check({ applicable: false, applicabilityReason: "Markdown-only change", resultDigest: undefined, exitCode: null });
  assert.ok(bind([inapplicable]).issues.some((issue) => issue.code === "inapplicable_required_check"));
  const allowed = bind([inapplicable], { allowInapplicable: ["tests"] });
  assert.equal(allowed.ok, true);
  assert.equal(allowed.bound[0].status, "not_applicable");
  const noReason = bind([check({ ...inapplicable, applicabilityReason: "" })], { allowInapplicable: ["tests"] });
  assert.ok(noReason.issues.some((issue) => issue.code === "missing_applicability_reason"));
});
