import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTable, collect, END, render, START } from "../../../scripts/kiro-stats.mjs";

function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), "stats-"));
  const put = (rel: string, text: string): void => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  };
  put(".kiro/steering/a.md", "---\ninclusion: always\n---\n# a");
  put(".kiro/steering/b.md", "---\ninclusion: fileMatch\n---\n# b");
  put(".kiro/steering/c.md", "---\ninclusion: always\n---\n# c");
  put(".kiro/specs/one/requirements.md", "### Requirement 1: x\n1. THE SYSTEM SHALL a.\n2. WHEN x THE SYSTEM SHALL b.\n### Requirement 2: y\n");
  put(".kiro/specs/one/tasks.md", "- [x] 1. a\n  - sub\n- [ ] 2. b\n- [x] 3. c\n");
  put(".kiro/hooks/h.json", JSON.stringify({ version: "v1", hooks: [{ trigger: "Stop" }, { trigger: "Stop" }, { trigger: "PostFileSave" }] }));
  put(".kiro/settings/mcp.json", JSON.stringify({ mcpServers: { x: {}, y: {} } }));
  put("mcp/village-oracle/src/tools/t1.ts", "export {};");
  put("mcp/village-oracle/src/tools/t2.ts", "export {};");
  put("tests/pbt/p.test.ts", "export {};");
  put("tests/pbt/notes.md", "x");
  return root;
}

describe("kiro-stats", () => {
  it("counts every kind of Kiro artefact", () => {
    expect(collect(fixture())).toEqual({
      steering: 3,
      inclusion: { always: 2, fileMatch: 1 },
      specs: 1,
      requirements: 2,
      ears: 2,
      done: 2,
      total: 3,
      hooks: 3,
      triggers: { Stop: 2, PostFileSave: 1 },
      servers: ["x", "y"],
      oracleTools: 2,
      pbtFiles: 1,
    });
  });

  it("handles a repo with no .kiro folder", () => {
    const c = collect(mkdtempSync(join(tmpdir(), "bare-")));
    expect(c.specs).toBe(0);
    expect(c.hooks).toBe(0);
    expect(c.servers).toEqual([]);
  });

  it("builds a table with the counts", () => {
    const table = buildTable(collect(fixture()));
    expect(table).toContain("1 (2 requirements, 2 EARS criteria, 2/3 tasks done)");
    expect(table).toContain("3 (2 always, 1 fileMatch)");
    expect(table).toContain("3 (1 PostFileSave, 2 Stop)");
  });

  it("replaces only the marked block", () => {
    const readme = `before\n${START}\nold\n${END}\nafter\n`;
    expect(render(readme, "NEW")).toBe(`before\n${START}\nNEW\n${END}\nafter\n`);
  });

  it("throws when the markers are missing or reversed", () => {
    expect(() => render("no markers", "x")).toThrow();
    expect(() => render(`${END}\n${START}`, "x")).toThrow();
  });
});
