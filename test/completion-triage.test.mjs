import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = join(root, "scripts", "completion-gate.mjs");
const board = join(root, "test", "fixtures", "completion", "triage-board");
const snapshot = () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      const stat = statSync(full);
      if (stat.isDirectory()) walk(full);
      else files.push({ file: full.slice(board.length), size: stat.size, mtimeMs: stat.mtimeMs, digest: createHash("sha256").update(readFileSync(full)).digest("hex") });
    }
  };
  walk(board);
  return files;
};
const triage = (ids) => spawnSync(process.execPath, [cli, "triage", board, "--ids=" + ids], { cwd: root, encoding: "utf8" });

test("triage classifies explicitly scoped open fixture tasks with the next concrete check", () => {
  const result = triage("JM-101,JM-102,JM-103,JM-104,JM-105,JM-106,JM-107,JM-999");
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.readOnly, true);
  assert.equal(report.mutatesTasks, false);
  assert.equal(report.writesReceipts, false);
  assert.deepEqual(report.summary, { "ready for recheck": 1, "missing evidence": 2, incomplete: 1, "human review": 2 });
  const byId = new Map(report.records.map((record) => [record.id, record]));
  assert.equal(byId.get("JM-101").classification, "ready for recheck");
  assert.match(byId.get("JM-101").nextCheck, /strict gate/i);
  assert.equal(byId.get("JM-102").classification, "missing evidence");
  assert.equal(byId.get("JM-103").classification, "incomplete");
  assert.equal(byId.get("JM-104").classification, "human review");
  assert.match(byId.get("JM-104").nextCheck, /never authorizes deployment/i);
  assert.equal(byId.get("JM-106").classification, "missing evidence");
  assert.equal(byId.get("JM-107").classification, "human review");
  assert.deepEqual(byId.get("JM-107").reasons, ["historical_approval_revision_mismatch"]);
  assert.deepEqual(report.skippedDone, [{ id: "JM-105", status: "Done" }]);
  assert.deepEqual(report.notFound, ["JM-999"]);
});

test("triage is read-only for task files, statuses and receipts", () => {
  const before = snapshot();
  const result = triage("JM-101,JM-102,JM-103,JM-104,JM-105,JM-106,JM-107");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.stringify(result.stdout).includes("Checked and approved"), false);
  assert.deepEqual(snapshot(), before);
});

test("triage requires an explicit task scope and never defaults to scanning a board", () => {
  const result = spawnSync(process.execPath, [cli, "triage", board], { cwd: root, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /explicit --ids/i);
});
