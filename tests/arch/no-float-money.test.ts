import { describe, expect, it } from "vitest";
import { sourceFiles } from "./walk";

// Minor-unit values never meet floating-point maths. Helpers in src/money are the only place that may multiply or divide them.
const FLOAT_ON_MINOR = /\b\w*Minor\w*\s*[*/]\s*(?!\/)|[*/]\s*\w*Minor\b/;
const FLOAT_PARSE = /\b(parseFloat|Number)\(\s*[^)]*(amount|minor|balance)/i;
const ALLOWED_DIRS = ["src/money/"];

describe("no floating-point money", () => {
  const files = sourceFiles("src").filter((f) => !ALLOWED_DIRS.some((d) => f.rel.startsWith(d)));

  it("no multiplication or division of *Minor values outside src/money", () => {
    const offenders = files
      .filter((f) => f.text.split("\n").some((l) => !l.trim().startsWith("//") && FLOAT_ON_MINOR.test(l)))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("no parseFloat/Number on amount-like values outside src/money", () => {
    const offenders = files.filter((f) => FLOAT_PARSE.test(f.text)).map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("the detectors flag bad code and pass good code", () => {
    expect(FLOAT_ON_MINOR.test("const x = priceMinor * 1.075;")).toBe(true);
    expect(FLOAT_ON_MINOR.test("const x = 2 / totalMinor;")).toBe(true);
    expect(FLOAT_ON_MINOR.test("const x = mulRatio(priceMinor, rate);")).toBe(false);
    expect(FLOAT_PARSE.test("parseFloat(row.amount)")).toBe(true);
    expect(FLOAT_PARSE.test("parseAmount(row.amount)")).toBe(false);
  });
});
