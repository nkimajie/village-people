// Fails on stub markers in production paths and on disabled tests in tests/**.
// Patterns are assembled from fragments so this file does not match itself.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const frag = (...parts) => parts.join("");
const PROD_RULES = [
  { id: "todo-marker", re: new RegExp(`\\b${frag("TO", "DO")}\\b`) },
  { id: "fixme-marker", re: new RegExp(`\\b${frag("FIX", "ME")}\\b`) },
  { id: "xxx-marker", re: new RegExp(`\\b${frag("X", "XX")}\\b`) },
  { id: "not-implemented", re: new RegExp(frag("not ", "implemented"), "i") },
  { id: "lorem-ipsum", re: new RegExp(frag("lorem", " ipsum"), "i") },
  // `placeholder=` attributes and message keys named "placeholder" are real UI, not stubs.
  { id: "placeholder-word", re: new RegExp(`\\b${frag("place", "holder")}\\b(?!\\s*=)(?!"\\s*:)`, "i") },
  { id: "empty-catch", re: /catch\s*(\([^)]*\))?\s*\{\s*\}/ },
];
const TEST_RULES = [
  { id: "test-skip", re: new RegExp(`\\.${frag("sk", "ip")}\\(`) },
  { id: "test-only", re: new RegExp(`\\.${frag("on", "ly")}\\(`) },
  { id: "test-fixme", re: new RegExp(`test\\.${frag("fix", "me")}`) },
  { id: "test-todo", re: new RegExp(`(test|it)\\.${frag("to", "do")}`) },
];
const PROD_DIRS = ["src", "app", "mcp", "scripts", "messages"];
const TEST_DIRS = ["tests"];
const EXT = /\.(ts|tsx|js|jsx|mjs|cjs|json|css)$/;
const SKIP_DIR = new Set(["node_modules", ".next", "dist", "fixtures"]);
const SELF_ALLOWED = new Set(["scripts/check-stubs.mjs"]);

function* walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (SKIP_DIR.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (EXT.test(name)) yield p;
  }
}

export function scanText(text, rules) {
  const hits = [];
  text.split("\n").forEach((line, i) => {
    for (const r of rules) if (r.re.test(line)) hits.push({ line: i + 1, rule: r.id });
  });
  return hits;
}

/** Scans one file given its repo-relative path and text, choosing the rule set by directory. */
export function scanFile(rel, text) {
  const top = rel.split("/")[0] ?? "";
  if (SELF_ALLOWED.has(rel) || !EXT.test(rel)) return [];
  if (PROD_DIRS.includes(top)) return scanText(text, PROD_RULES).map((h) => ({ file: rel, ...h }));
  if (TEST_DIRS.includes(top)) return scanText(text, TEST_RULES).map((h) => ({ file: rel, ...h }));
  return [];
}

export function scanRepo(root) {
  const hits = [];
  const run = (dirs, rules) => {
    for (const d of dirs) {
      for (const file of walk(join(root, d))) {
        const rel = relative(root, file).split(sep).join("/");
        if (SELF_ALLOWED.has(rel)) continue;
        for (const h of scanText(readFileSync(file, "utf8"), rules)) hits.push({ file: rel, ...h });
      }
    }
  };
  run(PROD_DIRS, PROD_RULES);
  run(TEST_DIRS, TEST_RULES);
  return hits;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hits = scanRepo(process.cwd());
  if (hits.length > 0) {
    for (const h of hits) process.stderr.write(`${h.file}:${h.line} ${h.rule}\n`);
    process.stderr.write(`check-stubs: ${hits.length} violation(s)\n`);
    process.exit(1);
  }
  process.stdout.write("check-stubs: ok\n");
}
