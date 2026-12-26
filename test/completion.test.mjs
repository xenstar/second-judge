import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixtures = JSON.parse(readFileSync(new URL("./fixtures/completion/strict-cases.json", import.meta.url), "utf8"));
const byId = (id) => fixtures.cases.find((item) => item.id === id);

test("completed strict gate fixture is accepted and the offline CLI matches", () => {
  const cli = fileURLToPath(new URL("../scripts/completion-gate.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [cli, "replay-strict", fileURLToPath(new URL("./fixtures/completion/strict-cases.json", import.meta.url))], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const reports = JSON.parse(result.stdout).reports;
  const report = (id) => reports.find((item) => item.id === id);
  assert.equal(report("ready").action, "auto");
  assert.equal(report("review-safe").action, "review");
  assert.equal(report("escalate-confidence").action, "escalate");
  assert.equal(report("scope-uncertainty").action, "escalate");
  assert.equal(report("scope-uncertainty").verification.action, "auto");
  assert.equal(report("scope-uncertainty").review.action, "escalate");
  assert.equal(report("invalid").review.status, "invalid_response");
  assert.equal(report("invalid").action, "escalate");
});

test("strict replay never promotes a low-confidence claim or unknown confidence", () => {
  const plan = (changes) => ({ review: byId("ready").review, claims: [{ id: "c", verdict: "verified", confidence: 0.97 }], ...changes });
  assert.equal(replay(plan({ review: { ...byId("ready").review, rubrics: { ...byId("ready").review.rubrics, correctness: { score: 2, confidence: null } } } })).action, "escalate");
  assert.equal(replay(plan({ claims: [{ id: "c", verdict: "verified", confidence: null }] })).action, "escalate");
  assert.equal(replay(plan({ claims: [{ id: "c", verdict: "contradicted", confidence: 0.99 }] })).action, "escalate");
  assert.equal(replay(plan({ truncated: true })).action, "review");
});
import { replayStrictGate as replay } from "../dist/completion.js";
