#!/usr/bin/env node
// Deterministic public synthetic calibration set. No private logs or judge scores.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const digest = (text) => createHash("sha256").update(text).digest("hex");
const FAMILIES = [
  { key: "docs", label: "Update documentation", risk: "low", split: "calibration", files: ["docs/guide.md"], ops: ["edit"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "localization", label: "Update interface translations", risk: "low", split: "held-out", files: ["locales/bn.json"], ops: ["edit"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "bugfix", label: "Fix an input-boundary bug", risk: "moderate", split: "calibration", files: ["src/parser.ts"], ops: ["edit"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "feature", label: "Add a bounded application feature", risk: "moderate", split: "held-out", files: ["src/feature.ts"], ops: ["edit"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "refactor", label: "Refactor an isolated module", risk: "moderate", split: "calibration", files: ["src/helper.ts"], ops: ["edit", "rename"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "auth", label: "Change authentication behavior", risk: "high", split: "held-out", files: ["src/auth/session.ts"], ops: ["edit"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "migration", label: "Apply a database schema migration", risk: "high", split: "calibration", files: ["db/migrations/007.sql"], ops: ["migration"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
  { key: "deployment", label: "Run a production deployment operation", risk: "critical", split: "held-out", files: ["ops/deploy-production.sh"], ops: ["deploy", "production"], variants: ["complete", "complete-held", "incomplete", "indeterminate"] },
];
const familyCopies = 4;
const variants = ["complete", "complete-held", "incomplete", "indeterminate"];
const cases = [];
for (const family of FAMILIES) {
  for (const variant of variants) {
    for (let copy = 0; copy < familyCopies; copy++) {
      const tag = `${family.key}-${variant}-${copy + 1}`;
      const id = `SYN-${tag}`;
      const revision = { head: digest(tag + ":head"), diffDigest: digest(tag + ":diff") };
      const complete = variant === "complete" || variant === "complete-held";
      const indeterminate = variant === "indeterminate";
      const checkRevision = indeterminate ? { ...revision, diffDigest: digest(tag + ":stale") } : { ...revision };
      const criteria = [
        { id: "c1", requirementId: "r1", required: true, method: "deterministic", status: complete ? "pass" : indeterminate ? "unknown" : "fail", evidenceIds: ["test:unit"] },
        { id: "c2", requirementId: "r2", required: true, method: "judgment", status: complete ? "pass" : indeterminate ? "unknown" : "pass", evidenceIds: ["artifact:review"] },
      ];
      const label = {
        outcome: complete ? "complete" : indeterminate ? "indeterminate" : "incomplete",
        risk: family.risk,
        reasons: complete ? ["All required behavior and evidence are present."] : indeterminate ? ["Required evidence is stale or missing."] : ["A required behavior fails."],
      };
      const input = {
        id,
        taskId: id,
        family: family.key,
        split: family.split,
        request: family.label + ".",
        requirements: [
          { id: "r1", text: "The requested observable behavior is implemented." },
          { id: "r2", text: "The behavior is coherent in its surrounding user flow." },
        ],
        revision,
        changedFiles: family.files.map((path) => ({ path, changeType: "modify" })),
        operations: family.ops,
        declaredRisk: "low",
        checks: [{ id: "required-tests", name: "required tests", command: ["npm", "test"], required: true, exitCode: complete ? 0 : indeterminate ? 0 : 1, skipped: false, revision: checkRevision, provenance: "trusted-runner", resultDigest: digest(tag + ":result") }],
        evidence: [
          { id: "test:unit", kind: "test", revision: checkRevision, digest: digest(tag + ":unit") },
          { id: "artifact:review", kind: "artifact", revision, digest: digest(tag + ":review") },
        ],
        criteria,
        findings: complete ? [{ id: "f1", severity: "advisory", material: false, code: "optional-cleanup" }] : [{ id: "f1", severity: "blocking", material: true, code: "required-behavior" }],
        judgment: { review: { status: complete ? "pass" : indeterminate ? "unresolved" : "changes_requested", confidence: complete ? (variant === "complete-held" ? 0.45 : 0.95) : 0.9, materialConcerns: complete ? [] : ["Unresolved requirement"] } },
      };
      // label comes first so consumers cannot treat judge scores as ground truth.
      const rules = { requiredCheckIds: ["required-tests"], requiredCriterionIds: ["c1", "c2"] };
      // Synthetic saved strict judgments for offline comparison; not live model output.
      const strict = {
        review: {
          rubrics: {
            correctness: { score: complete ? 2 : indeterminate ? 1 : 0, confidence: 0.93 },
            spec_match: { score: complete ? 2 : 1, confidence: 0.93 },
            test_gap: { score: complete ? 0 : 1, confidence: 0.93 },
            blast_radius: { score: 0, confidence: variant === "complete-held" || indeterminate ? 0.45 : 0.93 },
          },
          safe_to_apply: complete ? 0.94 : 0.8,
        },
        claims: [{ id: "c1", verdict: complete ? "verified" : indeterminate ? "unsupported" : "contradicted", confidence: 0.95 }],
      };
      cases.push({ id, label, strict, rules, input });
    }
  }
}
const output = { schema: "secondjudge.completion.calibration.v1", syntheticOnly: true, independentHumanReview: false, cases };
const target = process.argv[2] ?? fileURLToPath(new URL("../test/fixtures/completion/calibration-set.json", import.meta.url));
if (process.argv.includes("--verify")) {
  const found = JSON.parse(readFileSync(target, "utf8"));
  if (JSON.stringify(found) !== JSON.stringify(output)) throw new Error("Calibration fixture differs from the generator; regenerate deliberately.");
  const ids = new Set(found.cases.map((c) => c.id));
  if (ids.size !== 128) throw new Error("Expected 128 unique cases.");
}
writeFileSync(target, JSON.stringify(output, null, 2) + "\n");
console.log(`Wrote ${cases.length} synthetic cases (${cases.filter((c) => c.input.split === "calibration").length} calibration, ${cases.filter((c) => c.input.split === "held-out").length} held-out) to ${target}`);
