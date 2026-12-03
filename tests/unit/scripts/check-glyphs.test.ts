import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { missingGlyphs, REQUIRED_CODEPOINTS } from "../../../scripts/check-glyphs";

describe("check-glyphs", () => {
  it("finds ₦ € £ in the vendored Noto Sans", () => {
    const bytes = new Uint8Array(readFileSync("vendor/fonts/NotoSans-Regular.ttf"));
    expect(missingGlyphs(bytes)).toEqual([]);
  });

  it("requires the three currency code points", () => {
    expect([...REQUIRED_CODEPOINTS]).toEqual([0x20a6, 0x20ac, 0x00a3]);
  });

  it("throws on bytes that are not a font", () => {
    expect(() => missingGlyphs(new Uint8Array([1, 2, 3, 4]))).toThrow();
  });
});
