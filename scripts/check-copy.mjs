// Fails when the cultural-guardrail deny list matches messages/**, src/** or mcp/**.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_MARKER = "// guardrail-list: allowed";
const ALLOWED_PATHS = new Set([
  "src/server/ai/prompts/guardrails.ts",
  "src/server/ai/prompts/maigadi.system.ts",
  "src/ai/client/cultureGuard.ts",
]);
const DIRS = ["messages", "src", "mcp"];
const EXT = /\.(ts|tsx|js|jsx|mjs|json|md)$/;
const SKIP_DIR = new Set(["node_modules", ".next", "dist"]);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function buildMatchers(terms) {
  // Unicode-aware word boundaries so terms with tone marks match whole words only.
  return terms.map((term) => ({
    term,
    re: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(term)}(?![\\p{L}\\p{N}])`, "iu"),
  }));
}

export function scanText(text, matchers) {
  const hits = [];
  text.split("\n").forEach((line, i) => {
    for (const m of matchers) if (m.re.test(line)) hits.push({ line: i + 1, term: m.term });
  });
  return hits;
}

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
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (EXT.test(name)) yield p;
  }
}

export function scanRepo(root, terms) {
  const matchers = buildMatchers(terms);
  const hits = [];
  for (const d of DIRS) {
    for (const file of walk(join(root, d))) {
      const rel = relative(root, file).split(sep).join("/");
      const text = readFileSync(file, "utf8");
      if (ALLOWED_PATHS.has(rel) && text.split("\n")[0]?.trim() === ALLOWED_MARKER) continue;
      for (const h of scanText(text, matchers)) hits.push({ file: rel, ...h });
    }
  }
  return hits;
}

export function loadTerms(root) {
  const raw = JSON.parse(readFileSync(join(root, "scripts", "guardrail-denylist.json"), "utf8"));
  return raw.terms;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.cwd();
  const hits = scanRepo(root, loadTerms(root));
  if (hits.length > 0) {
    for (const h of hits) process.stderr.write(`${h.file}:${h.line} denied term "${h.term}"\n`);
    process.stderr.write(`check-copy: ${hits.length} guardrail violation(s)\n`);
    process.exit(1);
  }
  process.stdout.write("check-copy: ok\n");
}
