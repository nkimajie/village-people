import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scanRepo, scanText } from "../../../scripts/check-stubs.mjs";

const frag = (...p: string[]): string => p.join("");

function repoWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "stubs-"));
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, text);
  }
  return root;
}

describe("check-stubs", () => {
  it("passes clean production code", () => {
    const root = repoWith({ "src/a.ts": "export const a = 1;\n" });
    expect(scanRepo(root)).toEqual([]);
  });

  it.each([
    ["todo", `// ${frag("TO", "DO")}: later`],
    ["fixme", `// ${frag("FIX", "ME")}`],
    ["xxx", `// ${frag("X", "XX")}`],
    ["not implemented", `throw new Error("${frag("not ", "implemented")}")`],
    ["lorem", `const s = "${frag("Lorem", " ipsum")}";`],
    ["placeholder word", `// ${frag("place", "holder")} text`],
    ["empty catch", "try { run(); } catch (e) {}"],
  ])("fails on %s in src", (_name, line) => {
    const root = repoWith({ "src/a.ts": `${line}\n` });
    expect(scanRepo(root).length).toBeGreaterThan(0);
  });

  it("allows the placeholder attribute", () => {
    const root = repoWith({ "src/a.tsx": `<input ${frag("place", "holder")}={t("x")} />\n` });
    expect(scanRepo(root)).toEqual([]);
  });

  it.each([
    ["skip", `it${frag(".sk", "ip")}("x", () => {});`],
    ["only", `it${frag(".on", "ly")}("x", () => {});`],
    ["fixme", `test.${frag("fix", "me")}("x");`],
    ["todo", `it.${frag("to", "do")}("x");`],
  ])("fails on %s in tests", (_name, line) => {
    const root = repoWith({ "tests/unit/a.test.ts": `${line}\n` });
    expect(scanRepo(root).length).toBeGreaterThan(0);
  });

  it("reports 1-based line numbers", () => {
    const hits = scanText(`ok\n// ${frag("TO", "DO")}\n`, [{ id: "r", re: new RegExp(frag("TO", "DO")) }]);
    expect(hits).toEqual([{ line: 2, rule: "r" }]);
  });
});
