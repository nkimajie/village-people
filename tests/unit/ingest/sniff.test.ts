import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasConsistentDelimiter, sniff } from "@/ingest/sniff";

const fixture = (name: string): Uint8Array => new Uint8Array(readFileSync(join("tests", "fixtures", "specimens", name)));
const text = (s: string): Uint8Array => new TextEncoder().encode(s);

describe("sniff", () => {
  it.each([
    ["lantern-mfb.pdf", "pdf"],
    ["lantern-mfb-encrypted.pdf", "pdf"],
    ["lantern-mfb-scanned.pdf", "pdf"],
    ["access.xlsx", "xlsx"],
    ["gtbank.xls", "xls-html"],
    ["lantern-mfb.csv", "csv"],
    ["millennium.csv", "csv"],
    ["lantern-mfb-utf16.csv", "csv"],
    ["mojibake.csv", "csv"],
    ["alerts-mixed.txt", "txt"],
  ] as const)("%s → %s", (file, type) => {
    expect(sniff(fixture(file))).toBe(type);
  });

  it("finds %PDF- behind a junk prefix within 1 KB", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x0a, ...text("%PDF-1.7\n")]);
    expect(sniff(bytes)).toBe("pdf");
  });

  it("detects OLE2 legacy xls", () => {
    expect(sniff(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]))).toBe("xls");
  });

  it("does not trust a ZIP without a workbook", () => {
    expect(sniff(new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...text("word/document.xml")]))).toBe("unknown");
  });

  it("detects HTML and SpreadsheetML exports", () => {
    expect(sniff(text("  <!DOCTYPE html><html><table></table></html>"))).toBe("xls-html");
    expect(sniff(text("<table><tr><td>1</td></tr></table>"))).toBe("xls-html");
    expect(sniff(text('<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet">'))).toBe("xls-html");
  });

  it("ignores the file name entirely: a PDF renamed .csv is still a PDF", () => {
    expect(sniff(fixture("lantern-mfb.pdf"))).toBe("pdf");
  });

  it("returns unknown for empty and binary data", () => {
    expect(sniff(new Uint8Array())).toBe("unknown");
    expect(sniff(new Uint8Array(512).map((_, i) => (i * 37) % 32))).toBe("unknown");
  });

  it("tells delimited text from free text", () => {
    expect(hasConsistentDelimiter("a,b,c\n1,2,3\n")).toBe(true);
    expect(hasConsistentDelimiter('a;"x;y";c\n1;2;3\n')).toBe(true);
    expect(hasConsistentDelimiter("Hello there.\nYour account was credited.")).toBe(false);
    expect(hasConsistentDelimiter("one line, only")).toBe(false);
  });
});
