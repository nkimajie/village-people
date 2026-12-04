import { describe, expect, it } from "vitest";
import { auditMessages, flatten, icuSlots } from "../../../scripts/check-i18n";

const base = {
  en: { a: "Hello {name}", spirits: { x: { line: "You paid {amount}" } } },
  pcm: { a: "Hello {name}", spirits: { x: { line: "You pay {amount}" } } },
  "pt-PT": { a: "Olá {name}", spirits: { x: { line: "Pagaste {amount}" } } },
  meta: {},
};

describe("check-i18n", () => {
  it("accepts matching files", () => {
    expect(auditMessages(base)).toEqual([]);
  });

  it("flattens nested keys", () => {
    expect([...flatten({ a: { b: "x" } }).keys()]).toEqual(["a.b"]);
  });

  it("extracts slots including plural branches", () => {
    expect(icuSlots("{count, plural, one {# item for {who}} other {# items}} {amount}")).toEqual(["amount", "count", "who"]);
  });

  it("flags a missing key", () => {
    const issues = auditMessages({ ...base, pcm: { a: "Hello {name}" } });
    expect(issues.some((i) => i.rule === "parity" && i.key === "spirits.x.line")).toBe(true);
  });

  it("flags an extra key", () => {
    const issues = auditMessages({ ...base, pcm: { ...base.pcm, zzz: "x" } });
    expect(issues.some((i) => i.rule === "parity" && i.key === "zzz")).toBe(true);
  });

  it("flags a slot mismatch", () => {
    const issues = auditMessages({ ...base, "pt-PT": { ...base["pt-PT"], a: "Olá {nome}" } });
    expect(issues.some((i) => i.rule === "slots" && i.key === "a")).toBe(true);
  });

  it("flags Brazilian-only words in pt-PT", () => {
    const issues = auditMessages({ ...base, "pt-PT": { ...base["pt-PT"], a: "Abre o celular {name}" } });
    expect(issues.some((i) => i.rule === "brazilianism")).toBe(true);
  });

  it("does not flag a Brazilian word that sits inside a slot name", () => {
    const issues = auditMessages({
      en: { a: "{tela}" },
      pcm: { a: "{tela}" },
      "pt-PT": { a: "{tela}" },
      meta: {},
    });
    expect(issues).toEqual([]);
  });

  it("flags digits outside slots in spirit lines", () => {
    const issues = auditMessages({ ...base, en: { ...base.en, spirits: { x: { line: "You paid 500 {amount}" } } } });
    expect(issues.some((i) => i.rule === "spirit-digits" && i.locale === "en")).toBe(true);
  });

  it("allows the fixed per-currency reference copy", () => {
    const line = { spirits: { "kobo-termites": { line: { NGN: "₦50 stamp duty" } } } };
    expect(auditMessages({ en: line, pcm: line, "pt-PT": line, meta: {} })).toEqual([]);
  });

  it("flags _meta keys that do not exist", () => {
    const issues = auditMessages({ ...base, meta: { nope: { needsNativeReview: true, note: "x" } } });
    expect(issues.some((i) => i.rule === "meta")).toBe(true);
  });

  it("flags malformed _meta entries", () => {
    const issues = auditMessages({ ...base, meta: { a: { needsNativeReview: "yes" } } });
    expect(issues.some((i) => i.rule === "meta" && i.detail.includes("needsNativeReview"))).toBe(true);
  });

  it("accepts well-formed _meta entries", () => {
    expect(auditMessages({ ...base, meta: { a: { needsNativeReview: true, note: "tone" } } })).toEqual([]);
  });

  it("compares slots inside select branches", () => {
    const en = { a: "{tone, select, roast {Ha {amount}} other {Hi {amount}}}" };
    const bad = { a: "{tone, select, roast {Ha {total}} other {Hi {total}}}" };
    const issues = auditMessages({ en, pcm: en, "pt-PT": bad, meta: {} });
    expect(issues.some((i) => i.rule === "slots")).toBe(true);
  });
});
