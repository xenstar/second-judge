#!/usr/bin/env node
// Offline completion-gate research CLI. It never edits tasks or issues receipts.
import { readFileSync } from "node:fs";
import { replayStrictGate } from "../dist/completion.js";

const [command, file, ...flags] = process.argv.slice(2);
if (!file) {
  console.error("Usage: completion-gate replay-strict <capture.json>");
  process.exit(2);
}
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
if (command === "replay-strict") {
  const input = readJson(file);
  const captures = Array.isArray(input) ? input : Array.isArray(input.cases) ? input.cases : [input];
  const reports = captures.map((item) => ({ id: item.id ?? null, ...replayStrictGate(item) }));
  console.log(JSON.stringify(Array.isArray(input.cases) ? { id: input.id ?? null, reports } : reports.length === 1 ? reports[0] : reports, null, 2));
} else {
  console.error(`Unknown command: ${command}`);
  process.exit(2);
}
