import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = fileURLToPath(new URL("../scripts/completion-gate.mjs", import.meta.url));
const fixture = fileURLToPath(new URL("./fixtures/completion/calibration-set.json", import.meta.url));
const run = (split) => {
  const result = spawnSync(process.execPath, [cli, "shadow", fixture, `--split=${split}`], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
};

test("shadow comparison reports separate calibration and held-out metrics with strict still authoritative", () => {
  const calibration = run("calibration");
  const heldOut = run("held-out");
  assert.equal(calibration.mode, "shadow");
  assert.equal(calibration.liveAuthority, "strict");
  assert.equal(calibration.defaultEnabled, false);
  assert.equal(calibration.issuesReceipts, false);
  assert.equal(calibration.mutatesTasks, false);
  assert.equal(calibration.cases, 64);
  assert.equal(heldOut.cases, 64);
  assert.notDeepEqual(calibration.metrics.disagreements.ids, heldOut.metrics.disagreements.ids);
  for (const report of [calibration, heldOut]) {
    assert.equal(report.metrics.invalidRequests.rate, 0);
    assert.equal(report.metrics.criticalFalseApprovals.numerator, 0);
    assert.ok(report.metrics.medianAttempts <= 2);
    assert.ok(report.metrics.perRisk.low.correctCaseApprovalRate >= 0.9);
    assert.ok(report.metrics.perRisk.moderate.correctCaseApprovalRate >= 0.75);
    assert.equal(report.proposedTargets.assessment.lowCorrectCaseApproval, true);
    assert.equal(report.proposedTargets.assessment.moderateCorrectCaseApproval, true);
    assert.equal(report.proposedTargets.assessment.criticalFalseApprovals, true);
  }
  assert.equal(heldOut.metrics.perRisk.critical.total, 16);
  assert.ok(calibration.metrics.disagreements.ids.includes("SYN-docs-complete-held-1"));
  assert.ok(calibration.metrics.perRisk.low.requiredHumanHoldIds.length === 0);
});

test("report renders using only saved fixture inputs and does not mention or emit a receipt", () => {
  const report = run("all");
  assert.equal(report.cases, 128);
  const raw = readFileSync(fixture, "utf8");
  assert.equal(raw.includes("history.txt"), false);
  assert.equal(JSON.stringify(report).includes("Checked and approved"), false);
  assert.equal(report.proposedTargets.note.includes("independent verification"), true);
});
