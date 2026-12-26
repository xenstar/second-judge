import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = fileURLToPath(new URL("./fixtures/completion/calibration-set.json", import.meta.url));
const data = JSON.parse(readFileSync(fixture, "utf8"));

test("calibration fixture has independent synthetic labels, frozen splits and 128 unique task IDs", () => {
  assert.equal(data.syntheticOnly, true);
  assert.equal(data.independentHumanReview, false);
  assert.equal(data.cases.length, 128);
  assert.equal(new Set(data.cases.map((entry) => entry.id)).size, 128);
  assert.equal(data.cases.filter((entry) => entry.input.split === "calibration").length, 64);
  assert.equal(data.cases.filter((entry) => entry.input.split === "held-out").length, 64);
  assert.equal(data.cases.every((entry) => Object.keys(entry)[0] === "id" && Object.keys(entry)[1] === "label"), true);
  assert.equal(data.cases.every((entry) => entry.rules.requiredCheckIds.length === 1), true);
  assert.equal(data.cases.every((entry) => !("judgeScore" in entry)), true);
  for (const outcome of ["complete", "incomplete", "indeterminate"]) assert.ok(data.cases.some((entry) => entry.label.outcome === outcome));
});

test("generator reproduces the frozen fixture without network or private data", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/completion-calibration.mjs", import.meta.url)), fixture, "--verify"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /128 synthetic cases/);
});
