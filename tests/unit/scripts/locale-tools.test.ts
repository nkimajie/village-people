import { describe, expect, it } from "vitest";
import { groupByLocale } from "../../../scripts/list-native-review";
import { addLocaleToMeta, isValidCode } from "../../../scripts/new-locale";

describe("new-locale", () => {
  it("accepts language and region codes only", () => {
    for (const c of ["yo", "ig", "ha", "fr", "pt-BR", "pcm"]) expect(isValidCode(c), c).toBe(true);
    for (const c of ["", "EN", "pt_br", "../x", "english"]) expect(isValidCode(c), c).toBe(false);
  });

  it("flags every English key for the new locale and keeps existing flags", () => {
    const meta = { "a.b": { needsNativeReview: true, note: "keep me", locales: ["pcm"] } };
    const out = addLocaleToMeta(meta, { a: { b: "x", c: "y" } }, "yo");
    expect(out["a.b"]).toEqual({ needsNativeReview: true, note: "keep me", locales: ["pcm", "yo"] });
    expect(out["a.c"]?.locales).toEqual(["yo"]);
    expect(out["a.c"]?.needsNativeReview).toBe(true);
  });
});

describe("list-native-review", () => {
  it("groups flagged keys by locale and skips cleared ones", () => {
    const groups = groupByLocale({
      z: { needsNativeReview: true, note: "n1", locales: ["pt-PT", "pcm"] },
      a: { needsNativeReview: true, note: "n2", locales: ["pcm"] },
      done: { needsNativeReview: false, note: "ok", locales: ["pcm"] },
    });
    expect([...groups.keys()]).toEqual(["pcm", "pt-PT"]);
    expect(groups.get("pcm")?.map((i) => i.key)).toEqual(["a", "z"]);
    expect(groups.get("pt-PT")?.map((i) => i.key)).toEqual(["z"]);
  });
});
