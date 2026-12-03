import { describe, expect, it } from "vitest";
import {
  APPROVAL_TRAILER,
  commitMessageFromCommand,
  feeProvenanceReasons,
  messageReasons,
  parseDiff,
  stubReasons,
  weakenedReasons,
} from "../../../scripts/hooks/pre-commit-audit.mjs";

const f = (...p: string[]): string => p.join("");

/** Builds a minimal unified diff for one file. */
function diff(path: string, removed: string[], added: string[]): string {
  return [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    "@@ -1 +1 @@",
    ...removed.map((l) => `-${l}`),
    ...added.map((l) => `+${l}`),
  ].join("\n");
}

describe("parseDiff", () => {
  it("splits added and removed lines per file", () => {
    const parsed = parseDiff(diff("a.ts", ["old"], ["new1", "new2"]));
    expect(parsed).toEqual([{ path: "a.ts", added: ["new1", "new2"], removed: ["old"] }]);
  });
});

describe("weakened test detection", () => {
  it("passes a diff that only adds assertions", () => {
    expect(weakenedReasons(diff("tests/unit/a.test.ts", [], ["expect(a).toBe(1);"]))).toEqual([]);
  });

  it("passes a replaced assertion", () => {
    expect(weakenedReasons(diff("tests/unit/a.test.ts", ["expect(a).toBe(1);"], ["expect(a).toBe(2);"]))).toEqual([]);
  });

  it("flags removed assertions without replacement", () => {
    const r = weakenedReasons(diff("tests/unit/a.test.ts", ["expect(a).toBe(1);", "fc.assert(p);"], ["expect(a).toBe(1);"]));
    expect(r.join("\n")).toContain("assertion(s) removed");
  });

  it.each([
    ["skip", f("it", ".sk", "ip(\"x\", () => {});")],
    ["only", f("it", ".on", "ly(\"x\", () => {});")],
    ["fixme", f("test.", "fix", "me(\"x\");")],
    ["todo", f("it.", "to", "do(\"x\");")],
  ])("flags a test disabled with %s", (_n, line) => {
    expect(weakenedReasons(diff("tests/unit/a.test.ts", [], [line])).join("\n")).toContain("disabled or focused");
  });

  it("flags lowered numRuns but not raised", () => {
    expect(weakenedReasons(diff("tests/pbt/a.test.ts", ["{ numRuns: 200 }"], ["{ numRuns: 50 }"])).join()).toContain("numRuns lowered");
    expect(weakenedReasons(diff("tests/pbt/a.test.ts", ["{ numRuns: 200 }"], ["{ numRuns: 500 }"]))).toEqual([]);
  });

  it("flags raised pixel tolerance and threshold", () => {
    expect(weakenedReasons(diff("tests/e2e/a.spec.ts", ["maxDiffPixelRatio: 0.005"], ["maxDiffPixelRatio: 0.01"])).join()).toContain("maxDiffPixelRatio raised");
    expect(weakenedReasons(diff("tests/e2e/a.spec.ts", ["threshold: 0.1"], ["threshold: 0.3"])).join()).toContain("threshold raised");
  });

  it("flags a lowered toBeCloseTo precision", () => {
    expect(weakenedReasons(diff("tests/unit/a.test.ts", ["expect(x).toBeCloseTo(1, 6);"], ["expect(x).toBeCloseTo(1, 2);"])).join()).toContain("toBeCloseTo");
  });

  it("flags lowered coverage thresholds", () => {
    expect(weakenedReasons(diff("vitest.config.ts", ["thresholds: { lines: 85 }"], ["thresholds: { lines: 60 }"])).join()).toContain("coverage lines threshold lowered");
  });

  it("flags loosened bundle and Lighthouse budgets", () => {
    expect(weakenedReasons(diff("scripts/check-bundle.mjs", ["const JS_KB = 180;"], ["const JS_KB = 260;"])).join()).toContain("budget loosened");
    expect(weakenedReasons(diff("lighthouserc.json", ['"minScore": 0.85'], ['"minScore": 0.7'])).join()).toContain("minScore lowered");
    expect(weakenedReasons(diff("lighthouserc.json", ['"maxNumericValue": 2500'], ['"maxNumericValue": 4000'])).join()).toContain("maxNumericValue raised");
  });

  it("flags removed axe tags", () => {
    expect(weakenedReasons(diff("tests/e2e/a11y.spec.ts", [".withTags(['wcag2aa'])"], [])).join()).toContain("axe tags removed");
  });

  it("ignores non-test files", () => {
    expect(weakenedReasons(diff("src/a.ts", ["expect(a)"], []))).toEqual([]);
  });

  it("names the approval trailer that overrides these checks", () => {
    expect(APPROVAL_TRAILER).toBe("Tolerance-change-approved-by:");
  });
});

describe("fee provenance", () => {
  const before = { rules: { stamp: { amountMinor: 5000, lastVerified: "2026-01-01", sourceUrl: "https://a.example" } } };

  it("passes when nothing numeric changed", () => {
    expect(feeProvenanceReasons("src/data/fees.ng.2026.json", before, structuredClone(before))).toEqual([]);
  });

  it("passes when the number, date and source all changed", () => {
    const after = { rules: { stamp: { amountMinor: 6000, lastVerified: "2026-02-01", sourceUrl: "https://b.example" } } };
    expect(feeProvenanceReasons("src/data/fees.ng.2026.json", before, after)).toEqual([]);
  });

  it("flags a number change with stale provenance", () => {
    const after = { rules: { stamp: { amountMinor: 6000, lastVerified: "2026-01-01", sourceUrl: "https://a.example" } } };
    expect(feeProvenanceReasons("src/data/fees.ng.2026.json", before, after)).toHaveLength(1);
    const half = { rules: { stamp: { amountMinor: 6000, lastVerified: "2026-02-01", sourceUrl: "https://a.example" } } };
    expect(feeProvenanceReasons("src/data/fees.ng.2026.json", before, half)).toHaveLength(1);
  });
});

describe("commit message checks", () => {
  it("accepts Conventional Commits", () => {
    for (const m of ["feat(north-star): add health route", "fix: handle empty file", "chore(kiro)!: rename hooks"]) {
      expect(messageReasons(m)).toEqual([]);
    }
  });

  it("rejects other subjects", () => {
    for (const m of ["added stuff", "Feat: x", "feat(North): x", "feat:", "wip"]) {
      expect(messageReasons(m)).toHaveLength(1);
    }
  });

  it("extracts -m paragraphs from a shell command", () => {
    expect(commitMessageFromCommand('git commit -q -m "feat(a): b" -m "Task: a#1"')).toBe("feat(a): b\n\nTask: a#1");
    expect(commitMessageFromCommand("git commit -m 'fix: x'")).toBe("fix: x");
    expect(commitMessageFromCommand("git commit --amend")).toBeNull();
  });
});

describe("stub detection on staged files", () => {
  it("reports nothing for missing files", () => {
    expect(stubReasons(["src/does-not-exist.ts"])).toEqual([]);
  });

  it("reports nothing for a clean production file", () => {
    expect(stubReasons(["scripts/check-copy.mjs"])).toEqual([]);
  });
});
