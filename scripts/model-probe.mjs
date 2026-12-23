#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = join(homedir(), ".config", "opencode");
const ROUTING_FILE = join(BASE, "model-routing.json");
const HEALTH_FILE = join(BASE, "model-health.json");
const flags = new Set(process.argv.slice(2));
const quick = flags.has("--quick");
const zen = flags.has("--zen") || flags.has("--zen-only");
const zenOnly = flags.has("--zen-only");

function readJson(file, fallback) {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file, value) {
  mkdirSync(join(file, ".."), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  const body = JSON.stringify(value, null, 2) + "\n";
  writeFileSync(tmp, body, "utf8");
  try {
    renameSync(tmp, file);
  } catch {
    writeFileSync(file, body, "utf8");
    try { unlinkSync(tmp); } catch {}
  }
}

const routing = readJson(ROUTING_FILE, null);
if (!routing || !routing.chains) {
  console.error(`Cannot read routing chains from ${ROUTING_FILE}`);
  process.exit(1);
}

const chains = Object.values(routing.chains).filter(Array.isArray);
let models = quick ? chains.map((c) => c[0]).filter(Boolean) : chains.flat();
models = [...new Set(models)].sort();

models = models.filter((m) => {
  const isZen = m.startsWith("opencode/");
  if (zenOnly) return isZen;
  return isZen ? zen : false;
});

if (models.length === 0) {
  console.log("No probeable models selected. Routing is opencode-only; pass --zen to runtime-probe them.");
  process.exit(0);
}

const health = readJson(HEALTH_FILE, {});
const results = {};
const rows = [];

for (const model of models) {
  const started = Date.now();
  const opencodeBin = process.platform === "win32" ? "opencode.exe" : "opencode";
  const child = spawnSync(opencodeBin, ["run", "-m", model, "Reply with exactly: OK"], {
    encoding: "utf8",
    timeout: 60000,
    shell: false,
    windowsHide: true,
  });
  const ms = Date.now() - started;
  const ok = child.status === 0 && !child.error;
  const entry = { ok, ms, ts: Date.now() };
  if (!ok) {
    const detail = (child.error?.code || child.stderr || child.stdout || `exit ${child.status}`)
      .toString()
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 160);
    entry.error = detail || "opencode run failed";
  }
  health[model] = entry;
  results[model] = entry;
  rows.push({ model, ok, ms, note: entry.error || "" });
}

writeJsonAtomic(HEALTH_FILE, health);

const width = Math.max(20, ...rows.map((r) => r.model.length));
console.log(`${"MODEL".padEnd(width)}  OK     MS     NOTE`);
for (const row of rows) {
  console.log(`${row.model.padEnd(width)}  ${String(row.ok).padEnd(6)} ${String(row.ms).padEnd(6)} ${row.note}`);
}
const unhealthy = Object.values(health).filter((e) => e && e.ok === false).length;
console.log(`\nHealth written: ${HEALTH_FILE} (${unhealthy} unhealthy / ${Object.keys(health).length} tracked)`);
console.log("Run /reload (or restart opencode) so plugins/model-router re-routes agents onto healthy models.");
