import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { completionFingerprint, createCompletionLedger, evaluateCandidate, evaluateWithLedger } from "../dist/completion.js";

const data = JSON.parse(readFileSync(new URL("./fixtures/completion/calibration-set.json", import.meta.url), "utf8"));
const sample = (family, variant) => data.cases.find((entry) => entry.id === `SYN-${family}-${variant}-1`);
const context = { model: "test/model-a", policyVersion: "completion-candidate-v1" };

test("identical normalized evidence reuses a result without another evaluation", () => {
  const entry = sample("bugfix", "complete");
  let calls = 0;
  const evaluate = (input, rules) => { calls++; return evaluateCandidate(input, rules); };
  const first = evaluateWithLedger(entry.input, entry.rules, { ...context, evaluate });
  assert.equal(first.reused, false);
  assert.equal(calls, 1);
  const reworded = { ...entry.input, request: "Completely different wording.", criteria: entry.input.criteria.map((c) => ({ ...c, text: "New paraphrase" })), findings: [{ id: "new", severity: "advisory", material: false, code: "copydoc", message: "Reworded advice" }] };
  const second = evaluateWithLedger(reworded, entry.rules, { ...context, evaluate, ledger: first.ledger });
  assert.equal(second.reused, true);
  assert.equal(calls, 1);
  assert.equal(second.fingerprint, first.fingerprint);
});

test("fingerprint is scoped by task, change, evidence, rules, model and policy version", () => {
  const entry = sample("bugfix", "complete");
  const base = completionFingerprint(entry.input, entry.rules, context);
  assert.notEqual(base, completionFingerprint({ ...entry.input, taskId: "other" }, entry.rules, context));
  assert.notEqual(base, completionFingerprint({ ...entry.input, revision: { ...entry.input.revision, diffDigest: "different" } }, entry.rules, context));
  assert.notEqual(base, completionFingerprint({ ...entry.input, evidence: [{ ...entry.input.evidence[0], digest: "different" }, entry.input.evidence[1]] }, entry.rules, context));
  assert.notEqual(base, completionFingerprint(entry.input, { ...entry.rules, requiredCheckIds: ["other-check"] }, context));
  assert.notEqual(base, completionFingerprint(entry.input, entry.rules, { ...context, model: "test/model-b" }));
  assert.notEqual(base, completionFingerprint(entry.input, entry.rules, { ...context, policyVersion: "completion-candidate-v2" }));
});

test("three substantive unresolved evaluations stop with a concrete blocker and no fourth call", () => {
  const entry = sample("feature", "incomplete");
  let calls = 0;
  const evaluate = (input, rules) => { calls++; return evaluateCandidate(input, rules); };
  let ledger = createCompletionLedger();
  let state;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const changed = { ...entry.input, evidence: entry.input.evidence.map((item, index) => index === 0 ? { ...item, digest: String(attempt).repeat(64) } : item) };
    state = evaluateWithLedger(changed, entry.rules, { ...context, evaluate, ledger });
    ledger = state.ledger;
    assert.equal(state.attempts, attempt);
    assert.equal(state.reused, false);
  }
  assert.equal(state.exhausted, true);
  assert.equal(state.decision.action, "block");
  assert.equal(state.blocker.code, "evaluation_limit_reached");
  assert.match(state.blocker.nextAction, /changed diff with new evidence/i);
  assert.equal(calls, 3);
  const fourth = evaluateWithLedger({ ...entry.input, evidence: entry.input.evidence.map((item, index) => index === 0 ? { ...item, digest: "f".repeat(64) } : item) }, entry.rules, { ...context, evaluate, ledger });
  assert.equal(fourth.exhausted, true);
  assert.equal(fourth.attempts, 3);
  assert.equal(calls, 3);
});

test("identical resubmission reuses the blocker and a genuine approval clears the counter", () => {
  const entry = sample("feature", "incomplete");
  let calls = 0;
  const evaluate = (input, rules) => { calls++; return evaluateCandidate(input, rules); };
  let ledger = createCompletionLedger();
  const first = evaluateWithLedger(entry.input, entry.rules, { ...context, evaluate, ledger });
  ledger = first.ledger;
  const same = evaluateWithLedger(entry.input, entry.rules, { ...context, evaluate, ledger });
  assert.equal(same.reused, true);
  assert.equal(same.attempts, 1);
  const approved = sample("feature", "complete");
  const fixed = evaluateWithLedger({ ...approved.input, taskId: entry.input.taskId }, entry.rules, { ...context, evaluate, ledger });
  assert.equal(fixed.decision.action, "approve");
  assert.equal(fixed.attempts, 0);
  assert.equal(calls, 2);
});
