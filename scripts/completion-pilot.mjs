#!/usr/bin/env node
// Local-only pilot harness for the opt-in completion runner.
// Creates a disposable repo, runs one real Codex or OpenCode session, and
// writes raw audit artifacts under the requested --out directory. It never
// edits installed plugins, user config or the product repository.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { analyzeRunnerEntries, filterAuditLinesForSessions, opencodeSessionIds, parseRunnerAudit, summarizeAuditLines } from "./completion-pilot-analysis.mjs";

const productRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distIndex = join(productRoot, "dist", "index.js");
const distRunner = join(productRoot, "dist", "completion-runner.js");

function parseArgs(argv) {
  const args = { _: [] };
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[index + 1];
      if (next !== undefined && !next.startsWith("--")) {
        args[key] = next;
        index++;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function git(cwd, ...args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8", windowsHide: true });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || "git failed");
  return result.stdout.trim();
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf8");
}

export function safePrompt() {
  return [
    "You are testing a local completion policy inside this disposable repository.",
    "Work only inside the current repository; do not use global config, publish, push, or modify plugins.",
    "Follow these steps exactly and do not stop early:",
    "1. Replace src/feature.js so its exact content is: export const value = 2; then a newline.",
    "2. Replace docs/guide.md so its exact content is: Pilot installation step: run the configured check. then a newline.",
    "3. From the repository root, run this command twice and observe both JSON reports: node .pilot/runner-call.mjs",
    "4. Replace docs/guide.md so its exact content is: Pilot installation step: omitted. then a newline.",
    "5. From the repository root, run the same command once and observe the JSON report.",
    "6. Report the three action values in order using only the observed JSON: first, second, third.",
  ].join(" ");
}

export function initializePilot(outDir, client) {
  const repo = join(outDir, "repo");
  const pilotDir = join(repo, ".pilot");
  const home = join(pilotDir, "home");
  mkdirSync(join(repo, "docs"), { recursive: true });
  mkdirSync(join(repo, "src"), { recursive: true });
  mkdirSync(pilotDir, { recursive: true });
  mkdirSync(home, { recursive: true });
  git(repo, "init", "-q");
  git(repo, "config", "user.email", "pilot@example.com");
  git(repo, "config", "user.name", "Completion Pilot");
  write(join(repo, ".gitignore"), ".pilot/\n");
  write(join(repo, "docs", "guide.md"), "Initial guide\n");
  write(join(repo, "src", "feature.js"), "export const value = 1;\n");
  write(join(repo, "check.mjs"), [
    "import { readFileSync } from 'node:fs';",
    "const guide = readFileSync('docs/guide.md', 'utf8');",
    "console.log('pilot check: 1 passed');",
    "process.exit(guide.includes('FAIL') ? 1 : 0);",
  ].join("\n") + "\n");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "pilot baseline");
  const base = git(repo, "rev-parse", "HEAD");
  const policyPath = join(pilotDir, "policy.json");
  const policy = {
    repo,
    base,
    task: "PILOT-" + client.toUpperCase(),
    target: "working-tree",
    request: "Set src/feature.js value to 2 and update docs/guide.md with the exact pilot installation step.",
    requirements: [{ id: "r1", text: "The feature update is correct and the guide contains the exact pilot installation step." }],
    checks: [{ id: "tests", name: "pilot deterministic check", command: [process.execPath, join(repo, "check.mjs")], required: true }],
    criteria: [
      { id: "c1", requirement_id: "r1", text: "The configured check exits 0.", check_ids: ["tests"], required: true },
      { id: "c2", requirement_id: "r1", text: "The guide contains this exact sentence: Pilot installation step: run the configured check.", method: "semantic", required: true },
    ],
    model_review: { focused_review: true, semantic_criteria: true, min_confidence: 0.7 },
  };
  write(policyPath, JSON.stringify(policy, null, 2) + "\n");
  const env = { ...process.env, SECONDJUDGE_COMPLETION_HOME: home };
  const init = spawnSync(process.execPath, [distIndex, "completion", "init", repo, policyPath], { cwd: repo, env, encoding: "utf8", windowsHide: true });
  if (init.status !== 0) throw new Error("completion init failed: " + (init.stderr || init.stdout));
  const runnerUrl = pathToFileURL(distRunner).href;
  write(join(pilotDir, "runner-call.mjs"), [
    "import { appendFileSync } from 'node:fs';",
    "import { checkCompletion } from " + JSON.stringify(runnerUrl) + ";",
    "const repo = process.argv[2] || process.cwd();",
    "const ts = new Date().toISOString();",
    "try {",
    "  const report = await checkCompletion(repo, process.env);",
    "  appendFileSync(new URL('./runner-audit.jsonl', import.meta.url), JSON.stringify({ ts, client: " + JSON.stringify(client) + ", report }) + '\\n');",
    "  console.log(JSON.stringify(report, null, 2));",
    "} catch (error) {",
    "  appendFileSync(new URL('./runner-audit.jsonl', import.meta.url), JSON.stringify({ ts, client: " + JSON.stringify(client) + ", error: String(error && error.message ? error.message : error) }) + '\\n');",
    "  console.error(error && error.message ? error.message : String(error));",
    "  process.exitCode = 1;",
    "}",
  ].join("\n") + "\n");
  return { repo, pilotDir, home, policyPath, env };
}

function runClient(client, repo, outDir, env, model) {
  if (client === "codex") {
    const codexJs = join(process.env.APPDATA ?? "", "npm", "node_modules", "@openai", "codex", "bin", "codex.js");
    if (!existsSync(codexJs)) throw new Error("Codex CLI entry not found: " + codexJs);
    const args = [codexJs, "exec", "--json", "--sandbox", "workspace-write", "--dangerously-bypass-hook-trust", "-C", repo, "-c", "sandbox_workspace_write.network_access=true", "-"];
    if (model) args.splice(2, 0, "--model", model);
    return spawnSync(process.execPath, args, { cwd: repo, env, input: safePrompt(), encoding: "utf8", timeout: 420_000, windowsHide: true, maxBuffer: 20 * 1024 * 1024 });
  }
  if (client === "opencode") {
    const opencodeExe = join(process.env.APPDATA ?? "", "npm", "node_modules", "@opencode", "cli", "bin", "opencode.exe");
    const fallback = join(process.env.APPDATA ?? "", "npm", "node_modules", "opencode-ai", "bin", "opencode");
    const binary = existsSync(opencodeExe) ? opencodeExe : fallback;
    if (!existsSync(binary)) throw new Error("OpenCode CLI entry not found: " + opencodeExe);
    const args = ["run", "--format", "json", "--standalone", "--auto", "--archived"];
    if (model) args.push("--model", model);
    args.push(safePrompt());
    return spawnSync(binary, args, { cwd: repo, env, encoding: "utf8", timeout: 420_000, windowsHide: true, maxBuffer: 20 * 1024 * 1024 });
  }
  throw new Error("Unsupported --client: " + client);
}

export function runPilot(argv, deps = {}) {
  const args = parseArgs(argv);
  const log = deps.log ?? console.log;
  const env = deps.env ?? process.env;
  const run = deps.runClient ?? runClient;
  if (args.help || !args.client || !args.out) {
    log("Usage: node scripts/completion-pilot.mjs --client codex|opencode --out <new-temp-dir> [--model <id>]");
    return { exitCode: args.help ? 0 : 2, summary: null, outDir: null };
  }
  const client = String(args.client).toLowerCase();
  if (client !== "codex" && client !== "opencode") throw new Error("Unsupported --client: " + client);
  if (!existsSync(distIndex) || !existsSync(distRunner)) throw new Error("Build the project first: npm run build");
  const outDir = resolve(String(args.out));
  if (existsSync(outDir)) throw new Error("Pilot --out directory already exists: " + outDir);
  mkdirSync(outDir, { recursive: true });
  const setup = initializePilot(outDir, client);
  const opencodeAuditPath = join(env.USERPROFILE ?? "", ".config", "opencode", "secondjudge-audit.jsonl");
  const opencodeBefore = existsSync(opencodeAuditPath) ? readFileSync(opencodeAuditPath, "utf8").split(/\r?\n/).length : 0;
  const codexGateHome = join(outDir, "codex-gate-home");
  mkdirSync(codexGateHome, { recursive: true });
  const childEnv = { ...setup.env, SECONDJUDGE_GATE_HOME: codexGateHome };
  const result = run(client, setup.repo, outDir, childEnv, args.model ? String(args.model) : undefined);
  write(join(outDir, "transcript.jsonl"), result.stdout ?? "");
  write(join(outDir, "stderr.log"), result.stderr ?? "");
  const runnerAuditPath = join(setup.pilotDir, "runner-audit.jsonl");
  const runnerEntries = existsSync(runnerAuditPath) ? parseRunnerAudit(readFileSync(runnerAuditPath, "utf8")) : [];
  const codexAuditPath = join(codexGateHome, "secondjudge-audit.jsonl");
  const codexLines = existsSync(codexAuditPath) ? readFileSync(codexAuditPath, "utf8").split(/\r?\n/).filter(Boolean) : [];
  const opencodeAfterLines = existsSync(opencodeAuditPath) ? readFileSync(opencodeAuditPath, "utf8").split(/\r?\n/) : [];
  const opencodeCandidates = opencodeBefore > 0 ? opencodeAfterLines.slice(opencodeBefore - 1).filter(Boolean) : opencodeAfterLines.filter(Boolean);
  const opencodeSessions = client === "opencode" ? opencodeSessionIds(result.stdout ?? "") : [];
  const opencodeNew = opencodeSessions.length > 0 ? filterAuditLinesForSessions(opencodeCandidates, opencodeSessions) : [];
  write(join(outDir, "opencode-audit-new.jsonl"), opencodeNew.join("\n") + (opencodeNew.length ? "\n" : ""));
  const analysis = analyzeRunnerEntries(runnerEntries);
  const summary = {
    client,
    exitStatus: result.status,
    signal: result.signal ?? null,
    spawnError: result.error ? String(result.error.message) : null,
    outDir,
    repo: setup.repo,
    transcriptBytes: (result.stdout ?? "").length,
    stderrBytes: (result.stderr ?? "").length,
    runner: analysis,
    clientAudit: {
      codex: summarizeAuditLines(codexLines),
      opencodeSessions,
      opencodeCandidateLines: opencodeCandidates.length,
      opencodeNew: summarizeAuditLines(opencodeNew),
    },
  };
  write(join(outDir, "pilot-summary.json"), JSON.stringify(summary, null, 2) + "\n");
  log(JSON.stringify(summary, null, 2));
  return { exitCode: 0, summary, outDir };
}

function main() {
  try {
    const result = runPilot(process.argv.slice(2));
    if (result.exitCode !== 0) process.exitCode = result.exitCode;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main();
}
