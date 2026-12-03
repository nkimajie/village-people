// Blocks secrets and real statements from being written or committed.
// Exit 2 blocks the agent action (Kiro hooks) and exit 1 fails git hooks; stderr names file, line and rule, never the secret.
// Modes: --stdin (tool-call JSON) | --changed (git status) | --all (tracked files) | --stdin-text (raw text) | --files a b c
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const NIGERIAN_BANKS = /\b(GTBank|GTB|Guaranty Trust|Access Bank|Zenith|UBA|United Bank for Africa|First Bank|FirstBank|OPay|Moniepoint|Kuda|PalmPay)\b/i;
const SYNTHETIC_MARK = "SYNTHETIC SPECIMEN";
const FIXTURE_MARK = "// secret-scan:allow-fixture";

export const CONTENT_RULES = [
  { id: "anthropic-key", re: /sk-ant-[A-Za-z0-9_-]{20,}/ },
  { id: "openrouter-key", re: /sk-or-[A-Za-z0-9_-]{20,}/ },
  { id: "openai-key", re: /sk-(proj-)?[A-Za-z0-9_-]{32,}/ },
  { id: "aws-access-key", re: /AKIA[0-9A-Z]{16}/ },
  { id: "aws-session-key", re: /ASIA[0-9A-Z]{16}/ },
  { id: "google-api-key", re: /AIza[0-9A-Za-z_-]{35}/ },
  { id: "github-token", re: /gh[pousr]_[A-Za-z0-9]{36,}/ },
  { id: "github-pat", re: /github_pat_[A-Za-z0-9_]{60,}/ },
  { id: "private-key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { id: "next-public-secret", re: /NEXT_PUBLIC_[A-Z0-9_]*(KEY|TOKEN|SECRET|PASSWORD)/ },
  {
    id: "env-secret-line",
    re: /^(ANTHROPIC_API_KEY|OPENAI_API_KEY|GOOGLE_GENERATIVE_AI_API_KEY|OPENROUTER_API_KEY|AWS_SECRET_ACCESS_KEY|UPSTASH_REDIS_REST_TOKEN)=\s*\S+/,
  },
];

// The build document is copied in unchanged and quotes one obviously fake key inside a test description.
const EXEMPT_CONTENT = new Set(["docs/BUILD.md"]);

const norm = (p) => p.replace(/\\/g, "/").replace(/^\.\//, "");
const under = (p, ...prefixes) => prefixes.some((x) => p.startsWith(x));

/** Path-only rules. */
export function scanPath(rawPath) {
  const path = norm(rawPath);
  const base = path.split("/").pop() ?? path;
  const findings = [];
  if (/^\.env(\..+)?$/.test(base) && base !== ".env.example") findings.push({ line: 0, rule: "env-file" });
  if (/\.(pdf|xlsx|xls|csv)$/i.test(base) && !under(path, "tests/fixtures/", "public/demo/", "vendor/")) {
    findings.push({ line: 0, rule: "statement-file-type" });
  }
  if (/statement/i.test(base) && !under(path, "tests/fixtures/specimens/", "public/demo/")) {
    findings.push({ line: 0, rule: "statement-file-name" });
  }
  return findings;
}

/** Content rules. The path decides allow-listed fixtures. */
export function scanContent(rawPath, text) {
  const path = norm(rawPath);
  if (EXEMPT_CONTENT.has(path)) return [];
  const lines = text.split("\n");
  if (under(path, "tests/unit/hooks/fixtures/") && lines[0]?.trim() === FIXTURE_MARK) return [];
  const findings = [];
  lines.forEach((line, i) => {
    for (const r of CONTENT_RULES) if (r.re.test(line)) findings.push({ line: i + 1, rule: r.id });
  });
  if (!text.includes(SYNTHETIC_MARK)) {
    lines.forEach((line, i) => {
      if (/\b\d{10}\b/.test(line) && NIGERIAN_BANKS.test(line)) findings.push({ line: i + 1, rule: "account-number-near-bank" });
    });
  }
  return findings;
}

/** Collects strings from tool-call JSON fields that carry a path or new content. */
export function extractFromPayload(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const KEYS = new Set(["path", "file", "content", "text", "newStr", "new_str"]);
  const paths = [];
  const texts = [];
  const visit = (v, key) => {
    if (typeof v === "string") {
      if (key === "path" || key === "file") paths.push(v);
      else if (key !== undefined && KEYS.has(key)) texts.push(v);
    } else if (Array.isArray(v)) v.forEach((x) => visit(x, key));
    else if (v !== null && typeof v === "object") for (const [k, x] of Object.entries(v)) visit(x, k);
  };
  visit(data, undefined);
  const items = [];
  const target = paths[0] ?? "(stdin)";
  for (const p of paths) items.push({ path: p, text: null });
  for (const t of texts) items.push({ path: target, text: t });
  return items;
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function changedFiles() {
  return git(["status", "--porcelain", "-uall", "-z"])
    .split("\0")
    .filter((e) => e.length > 3 && !e.startsWith("D ") && !e.startsWith(" D"))
    .map((e) => e.slice(3));
}

function scanFiles(files) {
  const out = [];
  for (const f of files) {
    for (const x of scanPath(f)) out.push({ file: f, ...x });
    if (!existsSync(f) || !statSync(f).isFile()) continue;
    if (statSync(f).size > 5 * 1024 * 1024) continue;
    const buf = readFileSync(f);
    if (buf.includes(0)) continue;
    for (const x of scanContent(f, buf.toString("utf8"))) out.push({ file: f, ...x });
  }
  return out;
}

function report(findings, failCode) {
  if (findings.length === 0) return 0;
  for (const f of findings) process.stderr.write(`secret-scan: ${f.file}:${f.line} rule=${f.rule}\n`);
  process.stderr.write(`secret-scan: ${findings.length} finding(s). The matched values are not printed.\n`);
  return failCode;
}

export function scanStagedFindings(files) {
  return scanFiles(files);
}

function readStdin() {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  let code = 0;
  if (mode === "--stdin") {
    const raw = readStdin();
    const findings = [];
    for (const item of extractFromPayload(raw)) {
      if (item.text === null) for (const x of scanPath(item.path)) findings.push({ file: item.path, ...x });
      else for (const x of scanContent(item.path, item.text)) findings.push({ file: item.path, ...x });
    }
    code = report(findings, 2);
  } else if (mode === "--stdin-text") {
    code = report(scanContent("(stdin)", readStdin()).map((x) => ({ file: "(stdin)", ...x })), 1);
  } else if (mode === "--changed") {
    code = report(scanFiles(changedFiles()), 2);
  } else if (mode === "--all") {
    code = report(scanFiles(git(["ls-files", "-z"]).split("\0").filter(Boolean)), 1);
  } else if (mode === "--files") {
    code = report(scanFiles(process.argv.slice(3)), 1);
  } else {
    process.stderr.write("usage: secret-scan.mjs --stdin | --stdin-text | --changed | --all | --files <paths>\n");
    code = 64;
  }
  process.exit(code);
}
