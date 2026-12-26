import test from "node:test";
import assert from "node:assert/strict";
import { classifyRisk } from "../dist/completion.js";

const risk = (changedFiles, operations = ["edit"], extra = {}) => classifyRisk({ changedFiles, operations, ...extra });

test("documentation and localization are low; ordinary code is moderate", () => {
  assert.equal(risk([{ path: "docs/guide.md", changeType: "modify" }]).risk, "low");
  assert.equal(risk([{ path: "locales/bn.json", changeType: "modify" }]).risk, "low");
  assert.equal(risk([{ path: "src/feature.ts", changeType: "modify" }]).risk, "moderate");
  assert.equal(risk([{ path: "src/helper.ts", previousPath: "src/old-helper.ts", changeType: "rename" }]).risk, "moderate");
});

test("sensitive paths and operations escalate; highest applicable risk wins across files", () => {
  assert.equal(risk([{ path: "src/auth/session.ts", changeType: "modify" }]).risk, "high");
  assert.equal(risk([{ path: "db/migrations/007.sql", changeType: "modify" }], ["migration"]).risk, "high");
  assert.equal(risk([{ path: "docs/a.md", changeType: "modify" }, { path: "src/auth.ts", changeType: "modify" }]).risk, "high");
  assert.equal(risk([{ path: "src/a.ts", changeType: "modify" }], ["deploy", "production"]).risk, "critical");
  assert.equal(risk([{ path: "src/a.ts", changeType: "delete" }]).risk, "high");
});

test("caller risk labels cannot downgrade and unknown scope requires review", () => {
  assert.equal(risk([{ path: "src/auth/session.ts", changeType: "modify" }], ["edit"], { declaredRisk: "low" }).risk, "high");
  assert.equal(risk([], ["edit"]).risk, "high");
  assert.equal(risk([{ path: "src/a.ts", changeType: "unknown" }]).risk, "high");
  assert.equal(risk([{ path: "../secret.txt", changeType: "modify" }]).risk, "high");
  const ordinary = risk([{ path: "src/a.ts", changeType: "modify" }], ["edit"], { declaredRisk: "low" });
  assert.equal(ordinary.taskCompletionOnly, true);
  assert.equal(ordinary.privilegedAuthorizationRequired, false);
  const privileged = risk([{ path: "src/a.ts", changeType: "modify" }], ["deploy", "production"], { declaredRisk: "low" });
  assert.equal(privileged.privilegedAuthorizationRequired, true);
});
