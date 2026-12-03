// Counts what lives in .kiro/ and writes the "How we used Kiro" table into README.md between the KIRO-STATS markers.
// --check fails when the README table is stale.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const START = "<!-- KIRO-STATS:START -->";
export const END = "<!-- KIRO-STATS:END -->";

const list = (dir) => (existsSync(dir) ? readdirSync(dir) : []);
const read = (p) => readFileSync(p, "utf8");

export function collect(root) {
  const steeringDir = join(root, ".kiro", "steering");
  const inclusion = {};
  const steeringFiles = list(steeringDir).filter((f) => f.endsWith(".md"));
  for (const f of steeringFiles) {
    const mode = /^---\s*\n[\s\S]*?inclusion:\s*(\w+)/.exec(read(join(steeringDir, f)))?.[1] ?? "unknown";
    inclusion[mode] = (inclusion[mode] ?? 0) + 1;
  }

  const specsDir = join(root, ".kiro", "specs");
  const specs = list(specsDir).filter((d) => existsSync(join(specsDir, d, "tasks.md")));
  let requirements = 0;
  let ears = 0;
  let done = 0;
  let total = 0;
  for (const s of specs) {
    const req = join(specsDir, s, "requirements.md");
    if (existsSync(req)) {
      const text = read(req);
      requirements += (text.match(/^### Requirement /gm) ?? []).length;
      ears += text.split("\n").filter((l) => /\bSHALL\b/.test(l)).length;
    }
    const tasks = read(join(specsDir, s, "tasks.md"));
    done += (tasks.match(/^- \[x\] /gm) ?? []).length;
    total += (tasks.match(/^- \[[ x]\] /gm) ?? []).length;
  }

  const hooksDir = join(root, ".kiro", "hooks");
  const triggers = {};
  let hooks = 0;
  for (const f of list(hooksDir).filter((x) => x.endsWith(".json"))) {
    for (const h of JSON.parse(read(join(hooksDir, f))).hooks ?? []) {
      hooks += 1;
      triggers[h.trigger] = (triggers[h.trigger] ?? 0) + 1;
    }
  }

  const mcpPath = join(root, ".kiro", "settings", "mcp.json");
  const servers = existsSync(mcpPath) ? Object.keys(JSON.parse(read(mcpPath)).mcpServers ?? {}) : [];
  const toolsDir = join(root, "mcp", "village-oracle", "src", "tools");
  const oracleTools = list(toolsDir).filter((f) => f.endsWith(".ts")).length;

  const pbtFiles = list(join(root, "tests", "pbt")).filter((f) => f.endsWith(".test.ts")).length;

  return { steering: steeringFiles.length, inclusion, specs: specs.length, requirements, ears, done, total, hooks, triggers, servers, oracleTools, pbtFiles };
}

const fmt = (o) => Object.entries(o).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${v} ${k}`).join(", ");

export function buildTable(c) {
  return [
    "| Kiro feature | Count | Where |",
    "|---|---|---|",
    `| Specs | ${c.specs} (${c.requirements} requirements, ${c.ears} EARS criteria, ${c.done}/${c.total} tasks done) | \`.kiro/specs/\` |`,
    `| Steering | ${c.steering} (${fmt(c.inclusion)}) | \`.kiro/steering/\` |`,
    `| Agent hooks | ${c.hooks} (${fmt(c.triggers)}) | \`.kiro/hooks/\` |`,
    `| MCP servers | ${c.servers.length} (${c.servers.join(", ")}; village-oracle has ${c.oracleTools} tools) | \`.kiro/settings/mcp.json\`, \`mcp/village-oracle\` |`,
    `| Property-based test files | ${c.pbtFiles} | \`tests/pbt/\` |`,
  ].join("\n");
}

export function render(readme, table) {
  const a = readme.indexOf(START);
  const b = readme.indexOf(END);
  if (a === -1 || b === -1 || b < a) throw new Error("README.md is missing the KIRO-STATS markers");
  return `${readme.slice(0, a + START.length)}\n${table}\n${readme.slice(b)}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.cwd();
  const readmePath = join(root, "README.md");
  const next = render(read(readmePath), buildTable(collect(root)));
  if (process.argv.includes("--check")) {
    if (next !== read(readmePath)) {
      process.stderr.write("kiro-stats: README.md table is stale. Run `npm run kiro:stats`.\n");
      process.exit(1);
    }
    process.stdout.write("kiro-stats: README table is current\n");
  } else {
    writeFileSync(readmePath, next);
    process.stdout.write("kiro-stats: README.md updated\n");
  }
}
