import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { z } from "zod";
import { git, hash, repoHead, requireProof, snapshot, type Policy } from "./collector.js";
import {
  createCompletionLedger,
  evaluateCandidate,
  evaluateWithLedger,
  type CandidateDecision,
  type ChangedFile,
  type CompletionCaseInput,
  type CompletionCheck,
  type CompletionCriterion,
  type CompletionEvidence,
  type CompletionLedger,
  type CompletionRevision,
  type CompletionRequirement,
  type LedgerBlocker,
  type ProjectRules,
  type RiskReason,
} from "./completion.js";

const label = z.string().trim().min(1).max(2000);
const id = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/);
const revisionSchema = z.strictObject({ head: label, tree: label.optional(), diff_digest: label });

const rawPolicySchema = z.strictObject({
  repo: label,
  base: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),
  task: label,
  target: z.enum(["working-tree", "commit"]).default("working-tree"),
  request: label,
  requirements: z.array(z.strictObject({ id, text: label })).min(1).max(32),
  checks: z.array(z.strictObject({
    id,
    name: label,
    command: z.array(label).min(1).max(32),
    required: z.boolean().default(true),
  })).min(1).max(8),
  criteria: z.array(z.strictObject({
    id,
    requirement_id: id,
    text: label,
    check_ids: z.array(id).min(1).max(8),
    required: z.boolean().default(true),
  })).min(1).max(64),
  allow_inapplicable_checks: z.array(id).max(8).default([]),
  allow_inapplicable_criteria: z.array(id).max(64).default([]),
  operations: z.array(label).max(32).optional(),
}).superRefine((value, ctx) => {
  const unique = (field: string, values: string[]) => {
    if (new Set(values).size !== values.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${field} must not contain duplicates.` });
  };
  unique("requirements", value.requirements.map((item) => item.id));
  unique("checks", value.checks.map((item) => item.id));
  unique("criteria", value.criteria.map((item) => item.id));
  const requirementIds = new Set(value.requirements.map((item) => item.id));
  const checkIds = new Set(value.checks.map((item) => item.id));
  if (!value.checks.some((item) => item.required)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "At least one check must be required." });
  for (const check of value.checks) {
    if (!isAbsolute(check.command[0]!)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Check ${check.id} command must start with an absolute executable path.` });
  }
  if (!value.criteria.some((item) => item.required)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "At least one criterion must be required." });
  for (const criterion of value.criteria) {
    if (!requirementIds.has(criterion.requirement_id)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Criterion ${criterion.id} references unknown requirement ${criterion.requirement_id}.` });
    for (const checkId of criterion.check_ids) {
      if (!checkIds.has(checkId)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Criterion ${criterion.id} references unknown check ${checkId}.` });
    }
  }
  for (const checkId of value.allow_inapplicable_checks) {
    if (!checkIds.has(checkId)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `allow_inapplicable_checks references unknown check ${checkId}.` });
  }
  for (const criterionId of value.allow_inapplicable_criteria) {
    if (!value.criteria.some((item) => item.id === criterionId)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `allow_inapplicable_criteria references unknown criterion ${criterionId}.` });
  }
});
export type CompletionPolicy = z.infer<typeof rawPolicySchema>;

const ledgerSchema = z.object({
  version: z.literal(1),
  entries: z.record(z.string(), z.unknown()),
  tasks: z.record(z.string(), z.object({ unresolvedAttempts: z.number().int().min(0).max(3) })),
});

export type CompletionRunnerReport = {
  tool: "secondjudge_completion";
  mode: "candidate-runner";
  policy: "candidate";
  policy_version: "completion-candidate-v1";
  advisory: true;
  completion_authority: "strict secondjudge_gate receipt or explicit owner override";
  action: CandidateDecision["action"];
  risk: CandidateDecision["risk"];
  task: string;
  revision: { head: string; diff_digest: string };
  reasons: string[];
  blocking_findings: CandidateDecision["blockingFindings"];
  advisory_findings: CandidateDecision["advisoryFindings"];
  next_actions: string[];
  summary: {
    required_checks_passed: number;
    required_checks_total: number;
    required_criteria_passed: number;
    required_criteria_total: number;
    check_issues: number;
    criterion_issues: number;
  };
  checks: CandidateDecision["checks"];
  criteria: CandidateDecision["criteria"];
  risk_assessment: CandidateDecision["riskAssessment"];
  task_completion_only: true;
  privileged_authorization_required: boolean;
  ledger: { fingerprint: string; attempts: number; reused: boolean; exhausted: boolean; blocker?: LedgerBlocker };
  limitations: string[];
};

function realRepo(repo: string): string {
  requireProof(typeof repo === "string" && repo.length > 0 && isAbsolute(repo), "Provide an absolute Git repository path.");
  const root = realpathSync.native(repo);
  const top = git(root, "rev-parse", "--show-toplevel").trim();
  requireProof(samePath(realpathSync.native(top), root), "Use the Git repository root.");
  repoHead(root);
  return root;
}

function samePath(a: string, b: string) {
  return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
}

export function completionHome(env: NodeJS.ProcessEnv = process.env): string {
  return env.SECONDJUDGE_COMPLETION_HOME?.trim() || join(env.USERPROFILE || env.HOME || homedir(), ".secondjudge", "completion");
}

export function completionStateDir(repo: string, env: NodeJS.ProcessEnv = process.env): string {
  const root = realRepo(repo);
  const key = createHash("sha256").update(process.platform === "win32" ? root.toLowerCase() : root).digest("hex").slice(0, 24);
  return join(resolve(completionHome(env)), key);
}

function policyFile(stateDir: string): string {
  return join(stateDir, "policy.json");
}

function ledgerFile(stateDir: string): string {
  return join(stateDir, "ledger.json");
}

function readJsonFile(path: string, maxBytes = 128_000): unknown {
  const stat = lstatSync(path);
  requireProof(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1 && stat.size <= maxBytes, "Check the private completion state files.");
  return JSON.parse(readFileSync(path, "utf8"));
}

function writePrivateFile(path: string, content: string): void {
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, content, { encoding: "utf8", mode: 0o600 });
  renameSync(temp, path);
}

export function initCompletionPolicy(options: { repo: string; policyPath: string; force?: boolean; env?: NodeJS.ProcessEnv }): { stateDir: string; policyPath: string; task: string } {
  const env = options.env ?? process.env;
  const root = realRepo(options.repo);
  const absolutePolicy = resolve(options.policyPath);
  const parsed = rawPolicySchema.parse(JSON.parse(readFileSync(absolutePolicy, "utf8")));
  requireProof(samePath(realpathSync.native(parsed.repo), root), "The policy repo must match the provided Git repository root.");
  const normalized: CompletionPolicy = { ...parsed, repo: root, base: parsed.base.toLowerCase() };
  const stateDir = completionStateDir(root, env);
  const target = policyFile(stateDir);
  if (existsSync(target) && !options.force) throw new Error("A private completion policy already exists. Pass --force to replace it.");
  mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  const ledger = join(stateDir, "ledger.json");
  if (existsSync(ledger)) unlinkSync(ledger);
  writePrivateFile(target, JSON.stringify(normalized, null, 2) + "\n");
  return { stateDir, policyPath: target, task: normalized.task };
}

function loadPolicy(repo: string, env: NodeJS.ProcessEnv): { policy: CompletionPolicy; stateDir: string } {
  const root = realRepo(repo);
  const stateDir = completionStateDir(root, env);
  const path = policyFile(stateDir);
  requireProof(existsSync(path), "No private completion policy exists for this repository. Run `secondjudge-mcp completion init <repo> <policy.json>` first.");
  const policy = rawPolicySchema.parse(readJsonFile(path));
  requireProof(samePath(realpathSync.native(policy.repo), root), "The private policy belongs to a different repository.");
  return { policy: { ...policy, repo: root, base: policy.base.toLowerCase() }, stateDir };
}

function snapshotPolicy(policy: CompletionPolicy): Policy {
  return {
    repo: policy.repo,
    base: policy.base,
    task: policy.task,
    target: policy.target,
    request: policy.request,
    claims: ["completion evidence"],
    checks: [[process.execPath, "-e", "process.exit(0)"]],
    files: [],
  };
}

function splitNul(value: string): string[] {
  return value.split("\0").filter(Boolean);
}

function diffChangedFiles(policy: CompletionPolicy): ChangedFile[] {
  const options = ["--no-ext-diff", "--no-textconv", "--no-renames", "--ignore-submodules=none", "--no-color"];
  const diffArgs = policy.target === "commit" ? ["diff", "--cached", ...options, "--name-status", "-z", policy.base, "--"] : ["diff", ...options, "--name-status", "-z", policy.base, "--"];
  const tokens = splitNul(git(policy.repo, ...diffArgs));
  const files: ChangedFile[] = [];
  for (let index = 0; index + 1 < tokens.length; index += 2) {
    const status = tokens[index]?.[0] ?? "?";
    const path = tokens[index + 1]!;
    const changeType = status === "A" ? "add" : status === "D" ? "delete" : status === "M" || status === "T" ? "modify" : "unknown";
    files.push({ path, changeType });
  }
  if (policy.target === "working-tree") {
    for (const path of splitNul(git(policy.repo, "ls-files", "--others", "--exclude-standard", "-z"))) files.push({ path, changeType: "add" });
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

function safeEnvironment(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === "string" && /^(PATH|SYSTEMROOT|WINDIR|PATHEXT|TEMP|TMP|TMPDIR|LANG)$/i.test(key)) env[key] = value;
  }
  return env;
}

function runCheck(check: CompletionPolicy["checks"][number], revision: CompletionRevision, repo: string): CompletionCheck {
  requireProof(isAbsolute(check.command[0]!), `Check ${check.id} must use an absolute executable path.`);
  const result = spawnSync(check.command[0]!, check.command.slice(1), {
    cwd: repo,
    windowsHide: true,
    env: safeEnvironment(),
    timeout: 120_000,
    killSignal: "SIGKILL",
    maxBuffer: 50_000,
    shell: false,
  });
  const stdout = Buffer.isBuffer(result.stdout) ? result.stdout : Buffer.alloc(0);
  const stderr = Buffer.isBuffer(result.stderr) ? result.stderr : Buffer.alloc(0);
  const digest = hash(JSON.stringify({
    command: check.command,
    exitCode: result.status,
    signal: result.signal ?? null,
    error: result.error ? String(result.error.message) : null,
    stdout: hash(stdout),
    stderr: hash(stderr),
  }));
  return {
    id: check.id,
    name: check.name,
    command: check.command,
    required: check.required,
    exitCode: typeof result.status === "number" ? result.status : null,
    skipped: false,
    provenance: "trusted-runner",
    revision,
    resultDigest: digest,
  };
}

function revisionFromSnapshot(snap: ReturnType<typeof snapshot>): CompletionRevision {
  return { head: snap.manifest.head, diffDigest: snap.manifest.patch };
}

function buildCorrections(input: CompletionCaseInput, policy: CompletionPolicy, decision: CandidateDecision, blocker?: LedgerBlocker): string[] {
  const actions: string[] = [];
  const add = (text: string) => { if (!actions.includes(text)) actions.push(text); };
  const short = `${input.revision.head.slice(0, 12)} / diff ${input.revision.diffDigest.slice(0, 12)}`;
  const checkById = new Map(policy.checks.map((check) => [check.id, check]));
  for (const issue of decision.checks.issues) {
    const check = checkById.get(issue.checkId);
    const command = check?.command.join(" ") ?? issue.checkId;
    if (issue.code === "failed_check") add(`Fix required check '${issue.checkId}' so \`${command}\` exits 0 on revision ${short}; rerun the completion check.`);
    else if (issue.code === "stale_check") add(`Rerun required check '${issue.checkId}' on the current revision ${short}; its captured result belongs to different code.`);
    else if (issue.code === "missing_required_check") add(`Configure and run required check '${issue.checkId}' (${command}) on revision ${short}.`);
    else if (issue.code === "untrusted_check") add(`Replace check '${issue.checkId}' with a result executed by this trusted runner; self-reported results are not accepted.`);
    else if (issue.code === "skipped_check") add(`Do not skip required check '${issue.checkId}'; run \`${command}\` to completion on revision ${short}.`);
    else if (issue.code === "missing_result_digest" || issue.code === "missing_exit_status") add(`Capture a complete result for check '${issue.checkId}' (\`${command}\`): it needs an exit status and SHA-256 result digest.`);
    else if (issue.code === "missing_execution") add(`Configure an executable command array for check '${issue.checkId}'.`);
    else if (issue.code === "failed_tests" || issue.code === "invalid_test_counts") add(`Correct the failing or inconsistent test counts reported by check '${issue.checkId}'.`);
    else if (issue.code === "duplicate_check") add(`Keep exactly one captured result for check '${issue.checkId}'.`);
    else if (issue.code.startsWith("inapplicable") || issue.code === "missing_applicability_reason") add(`Run check '${issue.checkId}' normally or configure a permitted inapplicability with an explicit reason in the owner policy.`);
    else add(`Resolve check '${issue.checkId}': ${issue.message}`);
  }
  for (const issue of decision.criteria.issues) {
    if (issue.code === "criterion_failed") add(`Make acceptance criterion '${issue.criterionId}' pass; at least one required check backing it failed.`);
    else if (issue.code === "missing_required_criterion") add(`Add a result for required acceptance criterion '${issue.criterionId}' and bind it to current evidence.`);
    else if (issue.code === "uncovered_requirement") add(`Map at least one acceptance criterion to requirement '${issue.criterionId}' in the owner policy.`);
    else if (issue.code === "stale_evidence") add(`Refresh evidence for criterion '${issue.criterionId}'; it was captured for different code.`);
    else if (issue.code === "unknown_evidence" || issue.code === "missing_evidence_reference") add(`Bind criterion '${issue.criterionId}' to current check evidence.`);
    else if (issue.code === "truncated_evidence" || issue.code === "invalid_evidence") add(`Replace incomplete or malformed evidence for criterion '${issue.criterionId}'.`);
    else if (issue.code === "unknown_requirement") add(`Fix criterion '${issue.criterionId}' so it maps to a requirement in the owner policy.`);
    else if (issue.code === "invalid_criterion_response") add(`Re-evaluate malformed criterion '${issue.criterionId}'.`);
    else if (issue.code === "missing_requirements" || issue.code === "missing_required_criteria") add("Add at least one requirement and one required criterion to the owner policy.");
    else add(`Resolve criterion '${issue.criterionId}': ${issue.message}`);
  }
  for (const finding of decision.blockingFindings) {
    add(`Resolve blocking finding '${finding.code}'${finding.requirementId ? ` for requirement ${finding.requirementId}` : ""}: ${finding.message ?? "remove or fix the material issue."}`);
  }
  if (decision.risk === "moderate" && decision.action !== "block") add("Moderate-risk work needs a completed focused code review with no material concerns; this deterministic runner does not perform that review.");
  if (decision.risk === "high" || decision.risk === "critical") {
    add(`Obtain strict review and explicit human authorization bound to diff digest ${input.revision.diffDigest}; completion never authorizes deployment or privileged operations.`);
  }
  if (blocker) add(`${blocker.nextAction} (blocker: ${blocker.code}; attempts: ${blocker.attempts}; outstanding: ${blocker.codes.join(", ") || "unresolved review"})`);
  if (decision.action === "approve") add(`No correction required. Submit revision ${short} to secondjudge_gate for the authoritative strict receipt.`);
  return actions;
}

function loadLedger(stateDir: string): CompletionLedger {
  const path = ledgerFile(stateDir);
  if (!existsSync(path)) return createCompletionLedger();
  const parsed = ledgerSchema.parse(readJsonFile(path));
  return parsed as unknown as CompletionLedger;
}

export function checkCompletion(repo: string, env: NodeJS.ProcessEnv = process.env): CompletionRunnerReport {
  const { policy, stateDir } = loadPolicy(repo, env);
  const before = snapshot(snapshotPolicy(policy), stateDir);
  const revision = revisionFromSnapshot(before);
  const changedFiles = diffChangedFiles(policy);
  requireProof(changedFiles.length > 0, "No changed files were found against the pinned base.");
  requireProof(changedFiles.length <= 64, "The completion runner accepts at most 64 changed files.");
  const inputs = policy.checks;
  const run = inputs.map((check) => runCheck(check, revision, policy.repo));
  const after = snapshot(snapshotPolicy(policy), stateDir);
  const afterRevision = revisionFromSnapshot(after);
  const afterFiles = diffChangedFiles(policy);
  const stable = afterRevision.head === revision.head && afterRevision.diffDigest === revision.diffDigest &&
    JSON.stringify(afterFiles) === JSON.stringify(changedFiles);

  const evidence: CompletionEvidence[] = run.map((check) => ({
    id: `check:${check.id}`,
    kind: "test",
    revision,
    digest: check.resultDigest,
  }));
  const checksById = new Map(run.map((check) => [check.id, check]));
  const criteria: CompletionCriterion[] = policy.criteria.map((criterion) => {
    const linked = criterion.check_ids.map((checkId) => checksById.get(checkId)).filter((value): value is CompletionCheck => Boolean(value));
    const complete = linked.length === criterion.check_ids.length;
    const exitCodes = linked.map((check) => check.exitCode);
    const status: CompletionCriterion["status"] = !complete ? "invalid" : exitCodes.some((code) => code === null) ? "unknown" : exitCodes.some((code) => code !== 0) ? "fail" : "pass";
    return {
      id: criterion.id,
      requirementId: criterion.requirement_id,
      text: criterion.text,
      required: criterion.required,
      method: "deterministic",
      status,
      evidenceIds: criterion.check_ids.map((checkId) => `check:${checkId}`),
    };
  });
  const operations = policy.operations ?? [...new Set(changedFiles.map((file) => file.changeType === "delete" ? "delete" : file.changeType === "rename" ? "rename" : "edit"))];
  const input: CompletionCaseInput = {
    id: policy.task,
    taskId: policy.task,
    request: policy.request,
    revision,
    requirements: policy.requirements as CompletionRequirement[],
    criteria,
    evidence,
    changedFiles,
    operations,
    scope: "known",
    checks: run,
    findings: [],
    judgment: {},
  };
  const rules: ProjectRules = {
    requiredCheckIds: policy.checks.filter((check) => check.required).map((check) => check.id),
    requiredCriterionIds: policy.criteria.filter((criterion) => criterion.required).map((criterion) => criterion.id),
    allowInapplicableChecks: policy.allow_inapplicable_checks,
    allowInapplicableCriteria: policy.allow_inapplicable_criteria,
  };

  const ledger = stable ? loadLedger(stateDir) : createCompletionLedger();
  let decision: CandidateDecision;
  let ledgerInfo: CompletionRunnerReport["ledger"];
  if (!stable) {
    decision = evaluateCandidate(input, rules);
    decision = {
      ...decision,
      action: "block",
      reasons: ["Repository state changed while configured checks were running. Rerun the completion check against the final revision."],
      blockingFindings: [{ id: "repository_changed_during_checks", severity: "blocking", material: true, code: "repository_changed_during_checks", message: "HEAD, dirty diff or changed-file list differed before and after running checks." }],
    };
    ledgerInfo = { fingerprint: "", attempts: 0, reused: false, exhausted: false };
  } else {
    const result = evaluateWithLedger(input, rules, {
      model: "trusted-local-runner",
      policyVersion: "completion-candidate-v1",
      ledger,
      evaluate: evaluateCandidate,
    });
    decision = result.decision;
    ledgerInfo = { fingerprint: result.fingerprint, attempts: result.attempts, reused: result.reused, exhausted: result.exhausted, ...(result.blocker ? { blocker: result.blocker } : {}) };
    mkdirSync(stateDir, { recursive: true, mode: 0o700 });
    writePrivateFile(ledgerFile(stateDir), JSON.stringify(result.ledger, null, 2) + "\n");
  }

  const requiredCheckIds = new Set(rules.requiredCheckIds);
  const requiredCriterionIds = new Set(rules.requiredCriterionIds);
  const requiredChecksPassed = run.filter((check) => requiredCheckIds.has(check.id) && check.exitCode === 0).length;
  const requiredCriteriaPassed = criteria.filter((criterion) => requiredCriterionIds.has(criterion.id) && criterion.status === "pass").length;
  const corrections = buildCorrections(input, policy, decision, ledgerInfo.blocker);
  if (!stable) corrections.unshift("Rerun `secondjudge-mcp completion check <repo>` after all writing checks have finished; the checkout changed during this run.");
  return {
    tool: "secondjudge_completion",
    mode: "candidate-runner",
    policy: "candidate",
    policy_version: "completion-candidate-v1",
    advisory: true,
    completion_authority: "strict secondjudge_gate receipt or explicit owner override",
    action: decision.action,
    risk: decision.risk,
    task: policy.task,
    revision: { head: revision.head, diff_digest: revision.diffDigest },
    reasons: decision.reasons,
    blocking_findings: decision.blockingFindings,
    advisory_findings: decision.advisoryFindings,
    next_actions: corrections,
    summary: {
      required_checks_passed: requiredChecksPassed,
      required_checks_total: requiredCheckIds.size,
      required_criteria_passed: requiredCriteriaPassed,
      required_criteria_total: requiredCriterionIds.size,
      check_issues: decision.checks.issues.length,
      criterion_issues: decision.criteria.issues.length,
    },
    checks: decision.checks,
    criteria: decision.criteria,
    risk_assessment: decision.riskAssessment,
    task_completion_only: true,
    privileged_authorization_required: decision.privilegedAuthorizationRequired,
    ledger: ledgerInfo,
    limitations: [
      "This runner evaluates deterministic owner-configured checks and criteria only; it does not perform model-based focused review or semantic acceptance-criteria judgment.",
      "Candidate approval is advisory and cannot issue a receipt or unlock Backlog Done. Use the strict secondjudge_gate with complete evidence for authoritative completion.",
      "Risk rules are built-in defaults; project-specific owner risk rules are not yet configurable.",
    ],
  };
}

function usage(): string {
  return [
    "Usage: secondjudge-mcp completion init <repo> <policy.json> [--force]",
    "       secondjudge-mcp completion check <repo>",
  ].join("\n");
}

export async function runCompletionCli(args: string[]): Promise<number> {
  const [command, repo, policyPath, ...rest] = args;
  try {
    if (command === "init") {
      if (!repo || !policyPath) { console.error(usage()); return 2; }
      const result = initCompletionPolicy({ repo, policyPath, force: rest.includes("--force") || args.includes("--force") });
      console.log(JSON.stringify({ tool: "secondjudge_completion", command: "init", ...result }, null, 2));
      return 0;
    }
    if (command === "check") {
      if (!repo) { console.error(usage()); return 2; }
      const report = checkCompletion(repo);
      console.log(JSON.stringify(report, null, 2));
      return 0;
    }
    console.error(usage());
    return 2;
  } catch (error) {
    console.error(`Second Judge completion: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}