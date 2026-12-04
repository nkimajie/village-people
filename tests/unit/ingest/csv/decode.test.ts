import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { encodeWindows1252, isCp1252Representable } from "@/ingest/csv/cp1252";
import { decodeText, looksLikeText, mojibakeRatio, repairMojibake } from "@/ingest/csv/decode";
import { guessDelimiter, parseCsvText, readCsv } from "@/ingest/csv/readCsv";

const fixture = (name: string): Uint8Array => new Uint8Array(readFileSync(join("tests", "fixtures", "specimens", name)));

describe("decodeText", () => {
  it("honours BOMs", () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toEqual({ text: "A", encoding: "utf-8-bom" });
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00]))).toEqual({ text: "A", encoding: "utf-16le" });
    expect(decodeText(new Uint8Array([0xfe, 0xff, 0x00, 0x41]))).toEqual({ text: "A", encoding: "utf-16be" });
  });

  it("uses strict UTF-8 and falls back to windows-1252", () => {
    expect(decodeText(new TextEncoder().encode("Débito €"))).toEqual({ text: "Débito €", encoding: "utf-8" });
    expect(decodeText(encodeWindows1252("Débito €"))).toEqual({ text: "Débito €", encoding: "windows-1252" });
  });

  it("repairs UTF-8 text that was read as windows-1252 and saved again", () => {
    const original = "Transferência à Mãe, Débito, Prestação";
    // UTF-8 bytes read as windows-1252 and saved again as UTF-8.
    const broken = new TextDecoder("windows-1252").decode(new TextEncoder().encode(original));
    expect(mojibakeRatio(broken)).toBeGreaterThan(0.005);
    expect(repairMojibake(broken)).toBe(original);
    expect(decodeText(new TextEncoder().encode(broken))).toEqual({ text: original, encoding: "utf-8-repaired" });
  });

  it("leaves clean text and rare false positives alone", () => {
    expect(repairMojibake("Débito normal")).toBeNull();
    expect(repairMojibake(`${"x".repeat(1000)}Ã©`)).toBeNull();
  });

  it("reads the committed Portuguese windows-1252 specimen", () => {
    const { text, encoding } = decodeText(fixture("mojibake.csv"));
    expect(encoding).toBe("windows-1252");
    expect(text).toContain("Descrição");
    expect(text).toContain("Débito");
  });

  it("spots binary noise", () => {
    expect(looksLikeText("a,b\n1,2")).toBe(true);
    expect(looksLikeText("\u0000\u0001\u0002abc")).toBe(false);
    expect(looksLikeText("")).toBe(false);
  });

  it("knows what windows-1252 can hold", () => {
    expect(isCp1252Representable("Ação € —")).toBe(true);
    expect(isCp1252Representable("₦")).toBe(false);
    expect([...encodeWindows1252("₦5")]).toEqual([0x4e, 0x35]);
  });
});

describe("readCsv", () => {
  it("guesses ; for Portuguese exports and keeps comma decimals as text", () => {
    const { grid, delimiter } = readCsv(fixture("cgd.csv"));
    expect(delimiter).toBe(";");
    expect(grid[2]?.[0]).toBe("Data mov.");
    expect(grid[3]?.some((c) => /^\d{1,3}(\.\d{3})*,\d{2}$/.test(c))).toBe(true);
  });

  it("reads tab-separated UTF-16 files", () => {
    const { grid, delimiter, encoding } = readCsv(fixture("lantern-mfb-utf16.csv"));
    expect(encoding).toBe("utf-16le");
    expect(delimiter).toBe("\t");
    expect(grid[2]).toEqual(["Date", "Value Date", "Narration", "Reference", "Debit", "Credit", "Balance"]);
  });

  it("keeps quoted delimiters and newlines inside cells, and drops blank lines", () => {
    const { grid } = parseCsvText('a,b\n"1,000.00","line one\nline two"\n\n   \n3,4\n');
    expect(grid).toEqual([
      ["a", "b"],
      ["1,000.00", "line one\nline two"],
      ["3", "4"],
    ]);
  });

  it("guesses delimiters by line coverage", () => {
    expect(guessDelimiter("# title\nA;B;C\n1,00;2,50;3\n4,00;5,00;6\n")?.delimiter).toBe(";");
    expect(guessDelimiter("Hello, there\nAmt: NGN50,000.00\nDesc: x\nBal: y\n")).toBeNull();
    expect(guessDelimiter("only one line")).toBeNull();
  });

  it("keeps every value as a string", () => {
    expect(parseCsvText("x,y\n001,1e5\n").grid[1]).toEqual(["001", "1e5"]);
  });
});
