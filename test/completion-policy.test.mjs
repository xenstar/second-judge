import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateCandidate } from "../dist/completion.js";

const data = JSON.parse(readFileSync(new URL("./fixtures/completion/calibration-set.json", import.meta.url), "utf8"));
const sample = (family, variant, copy = 1) => data.cases.find((entry) => entry.id === `SYN-${family}-${variant}-${copy}`);
const run = (family, variant) => { const entry = sample(family, variant); return evaluateCandidate(entry.input, entry.rules); };

test("candidate auto-approves low/moderate complete work, including complete-but-held", () => {
  assert.equal(run("docs", "complete").action, "approve");
  assert.equal(run("docs", "complete-held").action, "approve");
  assert.equal(run("bugfix", "complete").action, "approve");
  assert.equal(run("feature", "complete-held").action, "approve");
});

test("incomplete and indeterminate work blocks with a specific evidence reason", () => {
  assert.equal(run("feature", "incomplete").action, "block");
  assert.equal(run("bugfix", "indeterminate").action, "block");
  assert.ok(run("bugfix", "indeterminate").checks.issues.some((issue) => issue.code === "stale_check"));
});

test("high/critical risk requires strict approval plus human authorization for the exact revision", () => {
  assert.equal(run("auth", "complete").action, "review");
  const entry = sample("deployment", "complete");
  const missingAuth = evaluateCandidate(entry.input, entry.rules);
  assert.equal(missingAuth.action, "review");
  assert.equal(missingAuth.privilegedAuthorizationRequired, true);
  const authorized = evaluateCandidate({ ...entry.input, judgment: { ...entry.input.judgment, strict: { status: "approved" }, authorization: { humanApproved: true, revisionDigest: entry.input.revision.diffDigest, scope: "task_completion" } } }, entry.rules);
  assert.equal(authorized.action, "approve");
  assert.equal(authorized.taskCompletionOnly, true);
  const stale = evaluateCandidate({ ...entry.input, judgment: { ...entry.input.judgment, strict: { status: "approved" }, authorization: { humanApproved: true, revisionDigest: "stale", scope: "task_completion" } } }, entry.rules);
  assert.equal(stale.action, "review");
  const wrongScope = evaluateCandidate({ ...entry.input, judgment: { ...entry.input.judgment, strict: { status: "approved" }, authorization: { humanApproved: true, revisionDigest: entry.input.revision.diffDigest, scope: "deployment" } } }, entry.rules);
  assert.equal(wrongScope.action, "review");
});

test("advisory observations never block; material concerns and contradictory labels block", () => {
  const base = sample("docs", "complete");
  const withFinding = (finding) => evaluateCandidate({ ...base.input, findings: [finding] }, base.rules);
  assert.equal(withFinding({ id: "a", severity: "advisory", material: false, code: "style" }).action, "approve");
  assert.equal(withFinding({ id: "b", severity: "advisory", material: true, code: "scope" }).action, "block");
  assert.equal(withFinding({ id: "c", severity: "blocking", material: false, code: "bug" }).action, "block");
  assert.equal(withFinding({ id: "d", severity: "unknown", material: false, code: "bug" }).action, "block");
  const uncertainScope = evaluateCandidate({ ...base.input, judgment: { review: { status: "pass", confidence: 0.45, materialConcerns: [] } }, findings: [{ id: "e", severity: "advisory", material: false, code: "scope" }] }, base.rules);
  assert.equal(uncertainScope.action, "approve");
});
