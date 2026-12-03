// Audits every commit: secrets, stubs, i18n parity, weakened tests or budgets, fee provenance, tracked .kiro/, conventional message.
// --kiro: reads the agent's tool-call JSON on stdin and only acts when the shell command contains `git commit`. Exit 2 blocks.
// --staged: git-native pre-commit. Exit 1 blocks.   --msg <file>: git-native commit-msg check.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { scanFile } from "../check-stubs.mjs";
import { scanStagedFindings } from "./secret-scan.mjs";

export const APPROVAL_TRAILER = "Tolerance-change-approved-by:";
export const CONVENTIONAL = /^(feat|fix|test|refactor|perf|docs|chore|build|ci|style)(\([a-z0-9-]+\))?!?: \S.*/;

const git = (args, opts = {}) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024, ...opts });

/** Splits a unified diff into per-file { path, added[], removed[] }. */
export function parseDiff(diff) {
  const files = [];
  let cur = null;
  for (const line of diff.split("\n")) {
    const m = /^\+\+\+ b\/(.+)$/.exec(line);
    if (m) {
      cur = { path: m[1], added: [], removed: [] };
      files.push(cur);
    } else if (cur !== null) {
      if (line.startsWith("+") && !line.startsWith("+++")) cur.added.push(line.slice(1));
      else if (line.startsWith("-") && !line.startsWith("---")) cur.removed.push(line.slice(1));
    }
  }
  return files;
}

const count = (lines, re) => lines.filter((l) => re.test(l)).length;
const nums = (line, re) => [...line.matchAll(re)].map((m) => Number(m[1]));

/** Reasons a diff weakens tests, tolerances, thresholds or budgets. */
export function weakenedReasons(diff) {
  const reasons = [];
  for (const f of parseDiff(diff)) {
    const isTest = f.path.startsWith("tests/");
    if (isTest) {
      const ASSERT = /\b(expect\(|assert|fc\.assert)/;
      const removed = count(f.removed, ASSERT);
      const added = count(f.added, ASSERT);
      if (removed > added) reasons.push(`${f.path}: ${removed - added} assertion(s) removed without replacement`);
      const frag = (...p) => p.join("");
      const DISABLE = new RegExp(`\\.${frag("sk", "ip")}\\(|\\.${frag("on", "ly")}\\(|\\.${frag("fix", "me")}\\b|(test|it|describe)\\.${frag("to", "do")}\\b`);
      if (count(f.added, DISABLE) > count(f.removed, DISABLE)) reasons.push(`${f.path}: a test was disabled or focused`);
      const rb = f.removed.flatMap((l) => nums(l, /numRuns:\s*(\d+)/g));
      const ab = f.added.flatMap((l) => nums(l, /numRuns:\s*(\d+)/g));
      if (rb.length > 0 && ab.length > 0 && Math.min(...ab) < Math.min(...rb)) reasons.push(`${f.path}: numRuns lowered`);
      for (const key of ["maxDiffPixelRatio", "threshold"]) {
        const re = new RegExp(`${key}:\\s*([0-9.]+)`, "g");
        const r = f.removed.flatMap((l) => nums(l, re));
        const a = f.added.flatMap((l) => nums(l, re));
        if (r.length > 0 && a.length > 0 && Math.max(...a) > Math.max(...r)) reasons.push(`${f.path}: ${key} raised`);
      }
      const cr = f.removed.flatMap((l) => nums(l, /toBeCloseTo\([^,]+,\s*(\d+)\)/g));
      const ca = f.added.flatMap((l) => nums(l, /toBeCloseTo\([^,]+,\s*(\d+)\)/g));
      if (cr.length > 0 && ca.length > 0 && Math.min(...ca) < Math.min(...cr)) reasons.push(`${f.path}: toBeCloseTo precision lowered`);
      if (count(f.removed, /withTags|wcag2a|wcag21a|wcag22a/) > count(f.added, /withTags|wcag2a|wcag21a|wcag22a/)) {
        reasons.push(`${f.path}: axe tags removed`);
      }
    }
    if (f.path === "vitest.config.ts") {
      for (const key of ["lines", "functions", "branches", "statements"]) {
        const re = new RegExp(`${key}:\\s*(\\d+)`, "g");
        const r = f.removed.flatMap((l) => nums(l, re));
        const a = f.added.flatMap((l) => nums(l, re));
        if (r.length > 0 && a.length > 0 && Math.min(...a) < Math.min(...r)) reasons.push(`vitest.config.ts: coverage ${key} threshold lowered`);
      }
    }
    if (f.path === "scripts/check-bundle.mjs") {
      const r = f.removed.flatMap((l) => nums(l, /(\d[\d_]*(?:\.\d+)?)/g));
      const a = f.added.flatMap((l) => nums(l, /(\d[\d_]*(?:\.\d+)?)/g));
      if (r.length > 0 && a.length > 0 && Math.max(...a) > Math.max(...r)) reasons.push("scripts/check-bundle.mjs: budget loosened");
    }
    if (f.path === "lighthouserc.json") {
      const rMin = f.removed.flatMap((l) => nums(l, /"minScore":\s*([0-9.]+)/g));
      const aMin = f.added.flatMap((l) => nums(l, /"minScore":\s*([0-9.]+)/g));
      if (rMin.length > 0 && aMin.length > 0 && Math.min(...aMin) < Math.min(...rMin)) reasons.push("lighthouserc.json: minScore lowered");
      const rMax = f.removed.flatMap((l) => nums(l, /"maxNumericValue":\s*([0-9.]+)/g));
      const aMax = f.added.flatMap((l) => nums(l, /"maxNumericValue":\s*([0-9.]+)/g));
      if (rMax.length > 0 && aMax.length > 0 && Math.max(...aMax) > Math.max(...rMax)) reasons.push("lighthouserc.json: maxNumericValue raised");
    }
  }
  return reasons;
}

/** Fee provenance: a numeric change to an entry must also change lastVerified and sourceUrl. */
export function feeProvenanceReasons(path, before, after) {
  const reasons = [];
  const walk = (b, a, trail) => {
    if (a === null || typeof a !== "object" || b === null || typeof b !== "object") return;
    if (!Array.isArray(a) && "lastVerified" in a) {
      const numericChanged = Object.keys(a).some((k) => typeof a[k] === "number" && b[k] !== a[k]);
      if (numericChanged && (a.lastVerified === b.lastVerified || a.sourceUrl === b.sourceUrl)) {
        reasons.push(`${path}: ${trail || "entry"} changed a number without updating lastVerified and sourceUrl`);
      }
    }
    for (const k of Object.keys(a)) walk(b[k], a[k], trail === "" ? String(k) : `${trail}.${k}`);
  };
  walk(before, after, "");
  return reasons;
}

/** Pulls the first -m message and every following -m paragraph out of a `git commit` shell command. */
export function commitMessageFromCommand(command) {
  const parts = [];
  for (const m of command.matchAll(/(?:-m|--message)(?:=|\s+)(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+))/g)) {
    parts.push(m[1] ?? m[2] ?? m[3] ?? "");
  }
  return parts.length === 0 ? null : parts.join("\n\n");
}

export function messageReasons(message) {
  const subject = message.split("\n")[0] ?? "";
  return CONVENTIONAL.test(subject) ? [] : [`commit subject "${subject}" is not a Conventional Commit (type(scope): summary)`];
}

export function stubReasons(files) {
  const out = [];
  for (const f of files) {
    let text;
    try {
      text = readFileSync(f, "utf8");
    } catch {
      continue;
    }
    for (const h of scanFile(f, text)) out.push(`${f}:${h.line} stub marker (${h.rule})`);
  }
  return out;
}

function showJson(rev, path) {
  try {
    return JSON.parse(git(["show", `${rev}:${path}`], { stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    return null;
  }
}

/** Runs every check against the staged state. `message` may be null when it cannot be read yet. */
export function audit({ message }) {
  const reasons = [];
  const staged = git(["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]).split("\0").filter(Boolean);

  for (const f of scanStagedFindings(staged)) reasons.push(`secrets/statements: ${f.file}:${f.line} rule=${f.rule}`);
  reasons.push(...stubReasons(staged));

  if (staged.some((f) => /^messages\/.+\.json$/.test(f))) {
    for (const [cmd, args] of [["npx", ["tsx", "scripts/check-i18n.ts"]], ["node", ["scripts/check-copy.mjs"]]]) {
      const r = spawnSync(cmd, args, { encoding: "utf8" });
      if (r.status !== 0) reasons.push(`${args.at(-1)} failed:\n${(r.stderr || r.stdout).trim()}`);
    }
  }

  const approved = message !== null && message.includes(APPROVAL_TRAILER);
  if (!approved) reasons.push(...weakenedReasons(git(["diff", "--cached", "-U0"])));

  for (const f of staged.filter((p) => /^src\/data\/fees\..+\.json$/.test(p))) {
    const after = showJson("", f);
    const before = showJson("HEAD", f);
    if (before !== null && after !== null) reasons.push(...feeProvenanceReasons(f, before, after));
  }

  if (spawnSync("git", ["check-ignore", "-q", ".kiro"]).status === 0) reasons.push(".kiro/ is git-ignored; it must stay tracked");
  if (message !== null) reasons.push(...messageReasons(message));
  return reasons;
}

function fail(reasons, code) {
  process.stderr.write(`pre-commit-audit: ${reasons.length} problem(s)\n`);
  reasons.forEach((r, i) => process.stderr.write(`${i + 1}. ${r}\n`));
  process.exit(code);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  if (mode === "--kiro") {
    let raw = "";
    try {
      raw = readFileSync(0, "utf8");
    } catch {
      raw = "";
    }
    let command = "";
    try {
      const data = JSON.parse(raw);
      const find = (v) => {
        if (typeof v === "string") return /\bgit\s+commit\b/.test(v) ? v : undefined;
        if (v !== null && typeof v === "object") for (const x of Object.values(v)) { const r = find(x); if (r !== undefined) return r; }
        return undefined;
      };
      command = find(data) ?? "";
    } catch {
      command = /\bgit\s+commit\b/.test(raw) ? raw : "";
    }
    if (command === "") process.exit(0);
    const reasons = audit({ message: commitMessageFromCommand(command) });
    if (reasons.length > 0) fail(reasons, 2);
  } else if (mode === "--staged") {
    const reasons = audit({ message: null });
    if (reasons.length > 0) fail(reasons, 1);
  } else if (mode === "--msg") {
    const message = readFileSync(process.argv[3], "utf8").replace(/^#.*$/gm, "").trim();
    const reasons = messageReasons(message);
    if (reasons.length > 0) fail(reasons, 1);
  } else {
    process.stderr.write("usage: pre-commit-audit.mjs --kiro | --staged | --msg <file>\n");
    process.exit(64);
  }
}
