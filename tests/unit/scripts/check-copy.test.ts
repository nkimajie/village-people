import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildMatchers, loadTerms, scanRepo, scanText } from "../../../scripts/check-copy.mjs";

interface Hit {
  line: number;
  term: string;
}

function repoWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "copy-"));
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, text);
  }
  return root;
}

const terms = loadTerms(process.cwd());

describe("check-copy", () => {
  it("loads a non-trivial deny list", () => {
    expect(terms.length).toBeGreaterThan(20);
  });

  it("matches whole words only, case-insensitively", () => {
    const m = buildMatchers(["juju"]);
    expect((scanText("Juju spirits", m) as Hit[]).length).toBe(1);
    expect((scanText("jujubes are sweets", m) as Hit[]).length).toBe(0);
  });

  it("matches tone-marked terms", () => {
    const m = buildMatchers(["Ifá"]);
    expect((scanText("the Ifá tray", m) as Hit[]).length).toBe(1);
  });

  it("fails when a denied term is in messages", () => {
    const root = repoWith({ "messages/en.json": `{"a":"${["Mami", "Wata"].join(" ")} is here"}` });
    expect((scanRepo(root, terms) as Hit[]).length).toBe(1);
  });

  it("passes clean copy", () => {
    const root = repoWith({ "messages/en.json": '{"a":"Wake the village"}' });
    expect(scanRepo(root, terms)).toEqual([]);
  });

  it("exempts the three guardrail files only when they carry the marker", () => {
    const body = `${["Ogbanje"].join("")} is avoided\n`;
    const marked = repoWith({ "src/ai/client/cultureGuard.ts": `// guardrail-list: allowed\n${body}` });
    expect(scanRepo(marked, terms)).toEqual([]);
    const unmarked = repoWith({ "src/ai/client/cultureGuard.ts": body });
    expect((scanRepo(unmarked, terms) as Hit[]).length).toBe(1);
    const elsewhere = repoWith({ "src/other.ts": `// guardrail-list: allowed\n${body}` });
    expect((scanRepo(elsewhere, terms) as Hit[]).length).toBe(1);
  });
});
