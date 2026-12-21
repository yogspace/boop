#!/usr/bin/env node
// `make updatecheck` (also at the end of every `make deploy`) – read-only,
// changes nothing, always exits 0:
//
//   node scripts/updatecheck.mjs          a few warning lines
//   node scripts/updatecheck.mjs --json   everything (for scripts/update.mjs)
//
// Checks this repo (the current directory):
// - next / react / react-dom / payload (+ @payloadcms/*) against the newest
//   version in the SAME line: same major; a prerelease keeps its channel
//   (beta → newer beta) or moves to the stable release of that major. Payload
//   and every @payloadcms/* package move together, to one version.
// - Node: pinned (24.23.0 in .nvmrc / Dockerfile) → newer release of that
//   major, security releases flagged; floating (22) → a security release
//   after the last deploy means: redeploy. End of life within 120 days.
// - `pnpm audit`.
// Majors are only listed as "needs a decision", never as targets.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const asJson = process.argv.includes("--json");
const dir = process.cwd();
const PAYLOAD = /^(payload|@payloadcms\/.+)$/;
const SEVERITIES = ["critical", "high", "moderate", "low", "info"];

// --- small helpers ----------------------------------------------------------

const sh = (cmd, argv) => {
  const r = spawnSync(cmd, argv, {
    cwd: dir,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    ok: r.status === 0,
    out: (r.stdout ?? "").trim(),
    err: (r.stderr ?? "").trim(),
  };
};
const read = (file) => {
  const path = join(dir, file);
  return existsSync(path) ? readFileSync(path, "utf8") : null;
};
const getJson = async (url, accept = "application/json") => {
  const r = await fetch(url, {
    headers: { accept },
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
};

/** "4.0.0-beta.12" → { major, minor, patch, pre: ["beta", 12] } */
const parse = (v) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(
    String(v).trim()
  );
  if (!m) return null;
  return {
    raw: m[0].replace(/^v/, ""),
    major: +m[1],
    minor: +m[2],
    patch: +m[3],
    pre: m[4] ? m[4].split(".").map((x) => (/^\d+$/.test(x) ? +x : x)) : [],
  };
};
const cmp = (a, b) => {
  for (const k of ["major", "minor", "patch"]) {
    if (a[k] !== b[k]) return a[k] - b[k];
  }
  if (!(a.pre.length || b.pre.length)) return 0;
  if (!a.pre.length) return 1; // stable > prerelease
  if (!b.pre.length) return -1;
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const x = a.pre[i];
    const y = b.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x - y;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
};
/** The version a spec like "^19.3.1", "16.4.6" or "4.0.0-beta.12" stands for. */
const specVersion = (spec) =>
  parse(String(spec ?? "").replace(/^[\^~>=<\s]+/, ""));

/** The newest version in the same line (see the header). */
const target = (current, versions) => {
  const cur = specVersion(current);
  if (!cur) return null;
  const candidates = versions
    .map(parse)
    .filter(Boolean)
    .filter((v) => v.major === cur.major)
    .filter((v) =>
      cur.pre.length ? !v.pre.length || v.pre[0] === cur.pre[0] : !v.pre.length
    );
  const best = candidates.sort(cmp).at(-1);
  return best && cmp(best, cur) > 0 ? best.raw : null;
};
const newerMajor = (current, distTags) => {
  const cur = specVersion(current);
  const latest = parse(distTags?.latest ?? "");
  return cur && latest && latest.major > cur.major ? latest.raw : null;
};

// --- the checks -------------------------------------------------------------

const scanGit = () => {
  sh("git", ["fetch", "--quiet", "origin"]);
  const branch = sh("git", ["branch", "--show-current"]).out;
  const dirty = sh("git", ["status", "--porcelain"])
    .out.split("\n")
    .filter(Boolean).length;
  const behind = sh("git", [
    "rev-list",
    "--count",
    `HEAD..origin/${branch}`,
  ]).out;
  const ahead = sh("git", [
    "rev-list",
    "--count",
    `origin/${branch}..HEAD`,
  ]).out;
  return { branch, dirty, behind: +behind || 0, ahead: +ahead || 0 };
};

const scanNode = async () => {
  const nvmrc = read(".nvmrc")?.trim() ?? null;
  const docker =
    /FROM\s+node:([0-9.]+)/.exec(read("Dockerfile") ?? "")?.[1] ?? null;
  const engines =
    JSON.parse(read("package.json") ?? "{}").engines?.node ?? null;
  const spec = (nvmrc ?? docker ?? "").replace(/^v/, "");
  const major = Number.parseInt(spec, 10);
  if (!major) return { nvmrc, docker, engines, note: "no Node version found" };
  const pinned = /^\d+\.\d+\.\d+$/.test(spec);
  const [index, schedule] = await Promise.all([
    getJson("https://nodejs.org/dist/index.json"),
    getJson(
      "https://raw.githubusercontent.com/nodejs/Release/main/schedule.json"
    ).catch(() => ({})),
  ]);
  const line = index.filter(
    (r) => Number.parseInt(r.version.slice(1), 10) === major
  );
  const latest = line[0]?.version.slice(1) ?? null;
  const eol = schedule[`v${major}`]?.end ?? null;
  const eolSoon = eol
    ? new Date(eol).getTime() - Date.now() < 120 * 864e5
    : false;
  const out = { nvmrc, docker, engines, major, pinned, latest, eol, eolSoon };
  if (pinned) {
    const cur = parse(spec);
    const newer = line.filter((r) => cmp(parse(r.version), cur) > 0);
    out.current = spec;
    out.target = newer.length ? latest : null;
    out.securityRelease = newer.some((r) => r.security);
  } else {
    // Floating ("22", "node:22-alpine"): the next image build takes the
    // newest patch by itself.
    const lastSecurity = line.find((r) => r.security);
    out.current = `${major} (floating)`;
    out.lastSecurityRelease = lastSecurity
      ? { version: lastSecurity.version.slice(1), date: lastSecurity.date }
      : null;
  }
  return out;
};

const scanPackages = async () => {
  const pkg = JSON.parse(read("package.json"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const names = Object.keys(deps).filter(
    (n) => n === "next" || n === "react" || n === "react-dom" || PAYLOAD.test(n)
  );
  const rows = await Promise.all(
    names.map(async (name) => {
      // The abbreviated document (versions and dist-tags) – the full one of
      // next runs to many megabytes.
      const info = await getJson(
        `https://registry.npmjs.org/${name.replace("/", "%2F")}`,
        "application/vnd.npm.install-v1+json"
      ).catch(() => null);
      if (!info) return null;
      const spec = deps[name];
      return {
        name,
        spec,
        current: specVersion(spec)?.raw ?? spec,
        target: target(spec, Object.keys(info.versions ?? {})),
        major: newerMajor(spec, info["dist-tags"]),
      };
    })
  );
  const found = rows.filter(Boolean);
  const payloadRows = found.filter((r) => PAYLOAD.test(r.name));
  const payloadTarget = payloadRows
    .map((r) => r.target)
    .filter(Boolean)
    .map(parse)
    .sort(cmp)
    .at(-1)?.raw;
  if (payloadTarget) {
    for (const r of payloadRows)
      r.target = r.current === payloadTarget ? null : payloadTarget;
  }
  return found;
};

const scanAudit = () => {
  const r = sh("pnpm", ["audit", "--json"]);
  let data;
  try {
    data = JSON.parse(r.out || "{}");
  } catch {
    return { error: (r.err || r.out).slice(0, 300) };
  }
  const advisories = Object.values(data.advisories ?? {}).map((a) => ({
    module: a.module_name,
    severity: a.severity,
    title: a.title,
    patched: a.patched_versions,
    vulnerable: a.vulnerable_versions,
    url: a.url,
    paths: [...new Set((a.findings ?? []).flatMap((f) => f.paths ?? []))].slice(
      0,
      3
    ),
  }));
  return { counts: data.metadata?.vulnerabilities ?? {}, advisories };
};

const findLastDeploy = () => {
  const r = sh("gh", [
    "run",
    "list",
    "--workflow",
    "deploy.yml",
    "--branch",
    "main",
    "--status",
    "success",
    "--limit",
    "1",
    "--json",
    "createdAt,headSha,url",
  ]);
  try {
    return JSON.parse(r.out)[0] ?? null;
  } catch {
    return null;
  }
};

const scan = async () => {
  const git = scanGit();
  const [node, packages] = await Promise.all([scanNode(), scanPackages()]);
  const audit = scanAudit();
  const lastDeploy = findLastDeploy();
  if (node.lastSecurityRelease && lastDeploy) {
    node.redeployForSecurity =
      new Date(node.lastSecurityRelease.date) > new Date(lastDeploy.createdAt);
  }
  const advisories = audit.advisories ?? [];
  const todo = {
    packages: packages
      .filter((p) => p.target)
      .map((p) => `${p.name} ${p.current} → ${p.target}`),
    node: node.target
      ? `Node ${node.current} → ${node.target}${node.securityRelease ? " (security)" : ""}`
      : null,
    redeploy: Boolean(node.redeployForSecurity),
    audit: advisories.map(
      (a) => `${a.severity}: ${a.module} (${a.title}) – fixed in ${a.patched}`
    ),
    highAudit: advisories.filter((a) =>
      ["high", "critical"].includes(a.severity)
    ).length,
    decide: [
      ...packages
        .filter((p) => p.major)
        .map((p) => `${p.name} ${p.current} → major ${p.major}`),
      ...(node.eolSoon ? [`Node ${node.major} ends ${node.eol}`] : []),
    ],
  };
  return {
    name: basename(dir),
    dir,
    git,
    node,
    packages,
    audit,
    lastDeploy,
    todo,
  };
};

// --- output -----------------------------------------------------------------

const briefLines = (r) => {
  // Payload with its @payloadcms/* packages and react with react-dom move
  // together – one line each.
  const ups = r.packages.filter((p) => p.target);
  const group = (label, rows) =>
    rows.length
      ? [
          `↑ ${label} ${[...new Set(rows.map((p) => p.current))].join("/")} → ${rows[0].target}`,
        ]
      : [];
  const payloadRows = ups.filter((p) => PAYLOAD.test(p.name));
  const reactRows = ups.filter(
    (p) => p.name === "react" || p.name === "react-dom"
  );
  const lines = [
    ...ups
      .filter((p) => !(payloadRows.includes(p) || reactRows.includes(p)))
      .map((p) => `↑ ${p.name} ${p.current} → ${p.target}`),
    ...group(`payload + @payloadcms/* (${payloadRows.length})`, payloadRows),
    ...group(reactRows.map((p) => p.name).join(" + "), reactRows),
  ];
  if (r.todo.node) lines.push(`↑ ${r.todo.node}`);
  if (r.todo.redeploy) {
    lines.push(
      `↻ Node ${r.node.lastSecurityRelease.version} (security) is newer than the last deploy – redeploy`
    );
  }
  const advisories = r.audit.advisories ?? [];
  if (advisories.length) {
    const counts = SEVERITIES.map((s) => [
      s,
      advisories.filter((a) => a.severity === s).length,
    ])
      .filter(([, n]) => n)
      .map(([s, n]) => `${n} ${s}`);
    const modules = [...new Set(advisories.map((a) => a.module))];
    lines.push(`! pnpm audit: ${counts.join(", ")} – ${modules.join(", ")}`);
  }
  if (r.audit.error) lines.push(`? pnpm audit failed: ${r.audit.error}`);
  for (const d of r.todo.decide) lines.push(`? needs a decision: ${d}`);
  return lines;
};

let result;
try {
  result = await scan();
} catch (error) {
  result = { name: basename(dir), dir, error: String(error?.message ?? error) };
}

if (asJson) {
  console.info(JSON.stringify(result, null, 2));
} else if (result.error) {
  console.info(`⚠ updatecheck ${result.name}: scan failed – ${result.error}`);
} else {
  const lines = briefLines(result);
  if (lines.length) {
    console.info(`⚠ updatecheck ${result.name}:`);
    for (const line of lines) console.info(`  ${line}`);
    console.info(
      "  → make update brings it up to date (majors stay a decision)"
    );
  } else {
    console.info(`✓ updatecheck ${result.name}: up to date, no advisories`);
  }
}
