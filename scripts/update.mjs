#!/usr/bin/env node
// `make update` – brings this repo (the current directory) up to date within
// its lines, as far as scripts/updatecheck.mjs lists it:
//
// - next / react / react-dom / payload + @payloadcms/*: to the newest version
//   of the same line – never a new major. Each specifier keeps its style (^,
//   ~, exact); package.json is edited as text, so its formatting stays.
// - Node, pinned (24.23.0): newest of the same major in .nvmrc, Dockerfile
//   (FROM node:…) and engines.node. Floating (22): nothing to change – after
//   a security release a redeploy rebuilds the image.
// - pnpm install; the audit's packages updated as far as their dependents'
//   ranges allow (`pnpm update --depth Infinity`). What needs an override or
//   a major stays – that is a decision.
// - Payload changed: generate:importmap and generate:types (if the scripts
//   exist).
//
// Prints the release notes to read before the deploy. Commits nothing; the
// Makefile runs `make check` afterwards. Exit 1 when a step fails.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.cwd();
const here = dirname(fileURLToPath(import.meta.url));
const PAYLOAD = /^(payload|@payloadcms\/.+)$/;

const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};
const run = (cmd, args) => {
  console.info(`→ ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { cwd: dir, stdio: "inherit" });
  if (r.status !== 0) fail(`${cmd} ${args.join(" ")} failed`);
};
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// --- what is due (the same scan as `make updatecheck`) ----------------------

const scan = spawnSync(
  process.execPath,
  [join(here, "updatecheck.mjs"), "--json"],
  {
    cwd: dir,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  }
);
let result;
try {
  result = JSON.parse(scan.stdout);
} catch {
  fail(
    `updatecheck.mjs gave no result${scan.stderr ? `: ${scan.stderr.trim()}` : ""}`
  );
}
if (result.error) fail(`scan failed: ${result.error}`);
if (result.git.behind) {
  fail(
    `${result.git.behind} commit(s) behind origin/${result.git.branch} – pull first`
  );
}
const { name } = result;

// --- package.json: versions as text -----------------------------------------

const pkgPath = join(dir, "package.json");
let pkgText = readFileSync(pkgPath, "utf8");
const pkg = JSON.parse(pkgText);
const changed = [];
for (const p of result.packages.filter((row) => row.target)) {
  const spec = pkg.dependencies?.[p.name] ?? pkg.devDependencies?.[p.name];
  if (!spec) continue;
  const prefix = /^[\^~]/.exec(spec)?.[0] ?? "";
  const pattern = new RegExp(
    `("${escapeRegExp(p.name)}"\\s*:\\s*)"${escapeRegExp(spec)}"`,
    "g"
  );
  pkgText = pkgText.replace(pattern, `$1"${prefix}${p.target}"`);
  changed.push(p);
}

// --- Node, when pinned --------------------------------------------------------

const node = result.node;
const nodeChanged = Boolean(node.pinned && node.target);
if (nodeChanged) {
  const nvmrc = join(dir, ".nvmrc");
  if (existsSync(nvmrc)) {
    writeFileSync(
      nvmrc,
      readFileSync(nvmrc, "utf8").replace(node.current, node.target)
    );
  }
  const dockerfile = join(dir, "Dockerfile");
  if (existsSync(dockerfile)) {
    writeFileSync(
      dockerfile,
      readFileSync(dockerfile, "utf8").replaceAll(
        `node:${node.current}`,
        `node:${node.target}`
      )
    );
  }
  // The lower bound in engines.node, its form kept ("^24.23.0 || >=26.13.1").
  const engines = pkg.engines?.node;
  if (engines?.includes(node.current)) {
    pkgText = pkgText.replace(
      new RegExp(`("node"\\s*:\\s*)"${escapeRegExp(engines)}"`),
      `$1"${engines.replace(node.current, node.target)}"`
    );
  }
}

writeFileSync(pkgPath, pkgText);

// --- report what is due -----------------------------------------------------

const advisories = result.audit.advisories ?? [];
const modules = [...new Set(advisories.map((a) => a.module))];
const nothing = !(changed.length || nodeChanged || modules.length);
if (nothing)
  console.info(`✓ ${name}: nothing to update within the current lines.`);
for (const p of changed) console.info(`↑ ${p.name} ${p.current} → ${p.target}`);
if (nodeChanged) {
  console.info(
    `↑ Node ${node.current} → ${node.target}${node.securityRelease ? " (security)" : ""}`
  );
}
if (node.redeployForSecurity) {
  console.info(
    `↻ Node ${node.lastSecurityRelease.version} (security) came after the last deploy – the next deploy rebuilds the image with it.`
  );
}
for (const d of result.todo.decide)
  console.info(`? needs a decision (left alone): ${d}`);
if (nothing) process.exit(0);

// --- install, audit within ranges, Payload's generated files ----------------

run("pnpm", ["install"]);
if (modules.length) {
  console.info(
    `→ pnpm audit: ${modules.join(", ")} – within the ranges their dependents allow`
  );
  run("pnpm", ["update", "--depth", "Infinity", ...modules]);
}
const scripts = pkg.scripts ?? {};
if (changed.some((p) => PAYLOAD.test(p.name))) {
  for (const script of ["generate:importmap", "generate:types"]) {
    if (scripts[script]) run("pnpm", [script]);
  }
}

// --- release notes ------------------------------------------------------------

const notes = [];
const payloadRow = changed.find((p) => p.name === "payload");
if (payloadRow) {
  const beta = /-/.test(payloadRow.target) ? " (a beta – read every one)" : "";
  notes.push(
    `payload ${payloadRow.current} → ${payloadRow.target}: every release in between, https://github.com/payloadcms/payload/releases${beta}`
  );
}
const nextRow = changed.find((p) => p.name === "next");
if (nextRow) {
  notes.push(
    `next ${nextRow.current} → ${nextRow.target}: https://github.com/vercel/next.js/releases`
  );
}
if (notes.length) {
  console.info(
    "\nRelease notes – read before `make deploy` (breaking changes, migrations):"
  );
  for (const n of notes) console.info(`  ${n}`);
}
