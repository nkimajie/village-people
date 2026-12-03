import { describe, expect, it } from "vitest";
import { sourceFiles } from "./walk";

describe("no upload endpoint", () => {
  it("no route handler reads multipart bodies", () => {
    const offenders = sourceFiles("src/app/api").filter((f) => /formData\(|multipart/i.test(f.text));
    expect(offenders.map((f) => f.rel)).toEqual([]);
  });

  it("the detector would catch a violation", () => {
    expect(/formData\(|multipart/i.test("const f = await req.formData();")).toBe(true);
    expect(/formData\(|multipart/i.test("Content-Type: multipart/form-data")).toBe(true);
  });
});
