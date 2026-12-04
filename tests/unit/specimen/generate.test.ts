import { describe, expect, it } from "vitest";
import { parseDate } from "@/dates/parseDate";
import { inferSeparators, parseAmount } from "@/money/parseAmount";
import { generate, presentedRows } from "@/specimen/generate";
import { layoutById, LAYOUTS } from "@/specimen/layouts";
import { int, mulberry32, pick } from "@/specimen/prng";
import { csvText, encodeWindows1252 } from "@/specimen/renderCsv";
import { renderAlerts } from "@/specimen/renderSms";
import { excelSerial } from "@/specimen/renderXlsx";
import { crc32 } from "@/specimen/png";
import { FICTIONAL_BANKS, SPECIMEN_WATERMARK } from "@/specimen/types";

describe("prng", () => {
  it("is deterministic per seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it("draws integers in range and picks from lists", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 200; i += 1) {
      const n = int(rng, 3, 5);
      expect(n >= 3 && n <= 5).toBe(true);
    }
    expect(["x"]).toContain(pick(rng, ["x"]));
    expect(() => pick(rng, [])).toThrow(RangeError);
  });
});

describe("generate", () => {
  it.each(LAYOUTS.map((l) => [l.id] as const))("%s: balances follow the rows exactly", (id) => {
    const ledger = generate(11, id);
    const balances = new Map<string, number>([[ledger.currency, ledger.openingMinor]]);
    for (const r of ledger.rows) {
      const prev = balances.get(r.currency) ?? 0;
      const delta = r.state === "COMPLETED" ? (r.direction === "in" ? r.amountMinor : -r.amountMinor) - r.feeMinor : 0;
      expect(r.balanceMinor).toBe(prev + delta);
      balances.set(r.currency, r.balanceMinor);
      expect(r.amountMinor).toBeGreaterThan(0);
    }
  });

  it("is chronological, fictional and reproducible", () => {
    const a = generate(5, "lantern-mfb", { months: 3 });
    expect(a).toEqual(generate(5, "lantern-mfb", { months: 3 }));
    const dates = a.rows.map((r) => r.date);
    expect(dates).toEqual([...dates].sort());
    expect(FICTIONAL_BANKS).toContain(a.bankDisplayName);
    expect(a.account.number).toMatch(/^0{6}\d{4}$/);
    expect(a.account.holder).toMatch(/SPECIMEN/);
  });

  it("honours a row target for long statements", () => {
    expect(generate(1, "lantern-mfb", { months: 6, rows: 780 }).rows.length).toBeGreaterThanOrEqual(780);
  });

  it("gives Revolut exchange legs and pending rows", () => {
    const r = generate(3, "revolut").rows;
    const legs = r.filter((x) => x.legGroup !== null);
    expect(legs.length).toBe(4);
    expect(new Set(legs.map((l) => l.currency))).toEqual(new Set(["EUR", "GBP"]));
    expect(r.some((x) => x.state === "PENDING")).toBe(true);
  });

  it("only times rows for layouts that print times", () => {
    expect(generate(1, "opay").rows.every((r) => r.time !== null)).toBe(true);
    expect(generate(1, "access").rows.every((r) => r.time === null)).toBe(true);
  });

  it("presents newest-first layouts in reverse", () => {
    const ledger = generate(1, "opay");
    expect(presentedRows(ledger, "desc")[0]).toEqual(ledger.rows.at(-1));
  });
});

describe("layout cells round-trip through the parsers' primitives", () => {
  it.each(LAYOUTS.map((l) => [l.id] as const))("%s cells match the header count and carry parseable dates", (id) => {
    const layout = layoutById(id);
    const ledger = generate(9, id);
    const rows = ledger.rows.filter((r) => r.state === "COMPLETED");
    for (const r of rows) expect(layout.cells(r)).toHaveLength(layout.headers.length);
    const first = rows[0];
    if (first === undefined) throw new Error("no rows");
    const dateCell = layout.cells(first)[id === "revolut" ? 2 : id === "wise" ? 1 : id === "monzo" ? 1 : 0] ?? "";
    expect(parseDate(dateCell, "DMY")?.date).toBe(first.date);
  });

  it("CGD amounts parse with the inferred Portuguese separators", () => {
    const layout = layoutById("cgd");
    const ledger = generate(2, "cgd");
    const balances = ledger.rows.map((r) => layout.cells(r)[5] ?? "");
    const style = inferSeparators(balances, 2);
    expect(style.decimal).toBe(",");
    const last = ledger.rows.at(-1);
    expect(parseAmount(balances.at(-1) ?? "", style, 2)?.minor).toBe(Math.abs(last?.balanceMinor ?? 0));
  });

  it("rejects unknown layouts", () => {
    expect(() => layoutById("real-bank")).toThrow(RangeError);
  });
});

describe("renderers", () => {
  it("starts every CSV with the watermark row and swaps headers on request", () => {
    const layout = layoutById("lantern-mfb");
    const ledger = generate(1, "lantern-mfb");
    const text = csvText(ledger, layout);
    expect(text.split("\r\n")[0]).toBe(`# ${SPECIMEN_WATERMARK}`);
    const swapped = csvText(ledger, layout, { swapDebitCredit: true }).split("\r\n")[2] ?? "";
    expect(swapped.indexOf("Credit")).toBeLessThan(swapped.indexOf("Debit"));
  });

  it("quotes cells that contain the delimiter", () => {
    const text = csvText(generate(1, "lantern-mfb"), layoutById("lantern-mfb"));
    expect(text).toMatch(/"\d{1,3},\d{3}\.\d{2}"/);
  });

  it("encodes windows-1252 for Portuguese text", () => {
    expect([...encodeWindows1252("ção €—")]).toEqual([0xe7, 0xe3, 0x6f, 0x20, 0x80, 0x97]);
  });

  it("computes Excel serials", () => {
    expect(excelSerial("2026-01-01")).toBe(46023);
    expect(excelSerial("1900-03-01")).toBe(61);
  });

  it("computes PNG CRCs", () => {
    expect(crc32(new TextEncoder().encode("IEND"))).toBe(0xae426082);
  });

  it("plants exactly two suspicious alerts among eleven", () => {
    const { text, truth } = renderAlerts();
    expect(truth).toHaveLength(11);
    expect(truth.filter((t) => t.suspicious)).toHaveLength(2);
    expect(text.split("\n\n")).toHaveLength(11);
  });
});
