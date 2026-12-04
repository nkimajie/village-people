import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { readWorkbook, scanHints, scoreGrid } from "@/ingest/excel/readWorkbook";
import { generate } from "@/specimen/generate";
import { seedFor } from "@/specimen/catalog";

const fixture = (name: string): Uint8Array => new Uint8Array(readFileSync(join("tests", "fixtures", "specimens", name)));

function book(sheets: Record<string, (string | number)[][]>, mutate?: (wb: XLSX.WorkBook) => void): Uint8Array {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
  mutate?.(wb);
  return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer);
}

describe("readWorkbook", () => {
  it("reads the Access-layout xlsx specimen with its header and every row", () => {
    const { sheets } = readWorkbook(fixture("access.xlsx"));
    const grid = sheets[0]?.grid ?? [];
    expect(grid[2]).toEqual(["Posted Date", "Value Date", "Description", "Debit", "Credit", "Balance"]);
    expect(grid.length - 3).toBe(generate(seedFor("access"), "access").rows.length);
  });

  it("reads HTML-as-xls exports through the same call", () => {
    const { sheets } = readWorkbook(fixture("gtbank.xls"));
    const grid = sheets[0]?.grid ?? [];
    expect(grid.some((r) => r.includes("Remarks"))).toBe(true);
    expect(sheets[0]?.score).toBeGreaterThan(10);
  });

  it("converts date-formatted serials to ISO dates, removing day/month ambiguity", () => {
    const { sheets } = readWorkbook(fixture("lantern-mfb-serials.xlsx"));
    const first = generate(seedFor("lantern-mfb"), "lantern-mfb").rows[0];
    expect(sheets[0]?.grid[3]?.[0]).toBe(first?.date);
  });

  it("honours the 1904 date system", () => {
    const bytes = book({ S: [["Date"], [0]] }, (wb) => {
      const ws = wb.Sheets["S"];
      const cell = ws?.["A2"] as XLSX.CellObject | undefined;
      if (cell !== undefined) cell.z = "yyyy-mm-dd";
      wb.Workbook = { WBProps: { date1904: true } };
    });
    expect(readWorkbook(bytes).sheets[0]?.grid[1]?.[0]).toBe("1904-01-01");
  });

  it("keeps every sheet that scores at least half of the best (multi-currency wallets)", () => {
    const rows = (cur: string): (string | number)[][] => [
      ["Date", "Description", "Amount", "Currency"],
      ["01/03/2026", "Glovo", "-12.50", cur],
      ["02/03/2026", "Salary", "2100.00", cur],
      ["03/03/2026", "Uber", "-8.40", cur],
    ];
    const { sheets } = readWorkbook(book({ EUR: rows("EUR"), GBP: rows("GBP"), Notes: [["Read me"], ["Nothing here"]] }));
    expect(sheets.map((s) => s.name).sort()).toEqual(["EUR", "GBP"]);
  });

  it("expands merged cells in header rows only", () => {
    const bytes = book({ S: [["Amount", ""], ["Debit", "Credit"], ["01/03/2026", "5.00"]] }, (wb) => {
      const ws = wb.Sheets["S"];
      if (ws !== undefined) ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
    });
    const grid = readWorkbook(bytes).sheets[0]?.grid ?? [];
    expect(grid[0]).toEqual(["Amount", "Amount"]);
    expect(grid[2]).toEqual(["01/03/2026", "5.00"]);
  });

  it("drops blank rows but remembers their source index", () => {
    const { sheets } = readWorkbook(book({ S: [["Date", "Amount"], ["", ""], ["01/03/2026", "5.00"]] }));
    expect(sheets[0]?.grid).toHaveLength(2);
    expect(sheets[0]?.sourceRows).toEqual([0, 2]);
  });

  it("rejects corrupt bytes", () => {
    expect(() => readWorkbook(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]))).toThrow();
  });
});

describe("account hints", () => {
  it("keeps only the last four digits, the currency and the holder", () => {
    const hints = scanHints([["Lantern Microfinance Bank"], ["Account Number", "0000000042"], ["Account Name:", "ADA SPECIMEN"], ["Currency", "NGN"]]);
    expect(hints).toEqual({ maskedNumber: "••0042", currency: "NGN", holderName: "ADA SPECIMEN" });
  });

  it("reads Portuguese labels with the name on the next line", () => {
    expect(scanHints([["Titular"], ["OBI SPECIMEN"]]).holderName).toBe("OBI SPECIMEN");
  });

  it("scores rows with a date and an amount", () => {
    expect(scoreGrid([["Date", "Amount"], ["01/03/2026", "1,234.56"], ["note", "x"]])).toBe(1);
  });
});
