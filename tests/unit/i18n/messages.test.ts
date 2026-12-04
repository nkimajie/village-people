import { describe, expect, it } from "vitest";
import { auditMessages, flatten, loadMessages, PT_BRAZILIAN_DENY } from "../../../scripts/check-i18n";

const SPIRIT_IDS = [
  "currency-vampire",
  "madam-debit-debit",
  "midnight-spender",
  "kobo-termites",
  "fake-alert-ghost",
  "mr-all-of-you",
  "bush-baby",
  "bunk-shaker",
  "harmattan-haze",
  "odds-whisperer",
  "echo-debit",
] as const;
const NO_ROAST = new Set(["odds-whisperer", "bunk-shaker"]);

const real = loadMessages(process.cwd());
const en = flatten(real.en);
const pcm = flatten(real.pcm);
const pt = flatten(real["pt-PT"]);

describe("the real message files", () => {
  it("pass the auditor", () => {
    expect(auditMessages(real)).toEqual([]);
  });

  it("have identical key sets in all three languages", () => {
    expect([...pcm.keys()].sort()).toEqual([...en.keys()].sort());
    expect([...pt.keys()].sort()).toEqual([...en.keys()].sort());
  });

  it("contain no empty strings", () => {
    for (const [locale, flat] of [["en", en], ["pcm", pcm], ["pt-PT", pt]] as const) {
      for (const [k, v] of flat) expect(v.trim(), `${locale}:${k}`).not.toBe("");
    }
  });

  it.each(SPIRIT_IDS)("spirit %s has name, description, line, why, aliases and at least one action", (id) => {
    expect(en.has(`spirits.${id}.name`)).toBe(true);
    expect(en.has(`spirits.${id}.description`)).toBe(true);
    expect(en.has(`spirits.${id}.line`) || en.has(`spirits.${id}.line.default`)).toBe(true);
    expect(en.has(`spirits.${id}.why`)).toBe(true);
    expect(en.has(`spirits.${id}.aliases`)).toBe(true);
    expect([...en.keys()].some((k) => k.startsWith(`spirits.${id}.actions.`) && k.endsWith(".title"))).toBe(true);
  });

  it("has a roast line for every spirit except odds-whisperer and bunk-shaker", () => {
    for (const id of SPIRIT_IDS) expect(en.has(`spirits.${id}.roast`), id).toBe(!NO_ROAST.has(id));
  });

  it("has Madam Debit-Debit's creep line only on her", () => {
    const creeps = [...en.keys()].filter((k) => k.endsWith(".creep"));
    expect(creeps).toEqual(["spirits.madam-debit-debit.creep"]);
  });

  it("uses the pt-PT spirit names from Part 1 §3.1", () => {
    expect(pt.get("spirits.currency-vampire.name")).toBe("O Vampiro do Câmbio");
    expect(pt.get("spirits.kobo-termites.name")).toBe("As Térmitas das Taxas");
    expect(pt.get("lang.prompt")).toBe("Escolhe a tua língua");
  });

  it("has the north-star line in every language", () => {
    expect(en.get("priv.north")).toBe("The raw file never leaves your device.");
    expect(pcm.get("priv.north")).toBeDefined();
    expect(pt.get("priv.north")).toBeDefined();
  });

  it("flags every key for native review in _meta", () => {
    for (const k of en.keys()) expect(Object.hasOwn(real.meta, k), k).toBe(true);
  });

  it("contains no Brazilian-only forms in pt-PT", () => {
    for (const [k, v] of pt) {
      for (const w of PT_BRAZILIAN_DENY) expect(new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "iu").test(v), `${k} has ${w}`).toBe(false);
    }
  });
});

describe("failing fixtures", () => {
  const ok = { a: "x {n}" };

  it("missing key fails", () => {
    expect(auditMessages({ en: { a: "x", b: "y" }, pcm: { a: "x" }, "pt-PT": { a: "x", b: "y" }, meta: {} })).not.toEqual([]);
  });

  it("slot drift fails", () => {
    expect(auditMessages({ en: ok, pcm: { a: "x {m}" }, "pt-PT": ok, meta: {} })).not.toEqual([]);
  });

  it("Brazilianism fails", () => {
    expect(auditMessages({ en: ok, pcm: ok, "pt-PT": { a: "o teu arquivo {n}" }, meta: {} })).not.toEqual([]);
  });

  it("digit in a spirit line fails", () => {
    const m = { spirits: { x: { line: "you paid 50 {n}" } } };
    expect(auditMessages({ en: m, pcm: m, "pt-PT": m, meta: {} })).not.toEqual([]);
  });

  it("dangling _meta key fails", () => {
    expect(auditMessages({ en: ok, pcm: ok, "pt-PT": ok, meta: { zz: { needsNativeReview: true, note: "" } } })).not.toEqual([]);
  });
});
