import fc from "fast-check";
import Papa from "papaparse";
import { describe, it } from "vitest";
import { encodeWindows1252, isCp1252Representable } from "@/ingest/csv/cp1252";
import { readCsv } from "@/ingest/csv/readCsv";
import { csvDelimiter, csvEncoding, csvGrid } from "./arbitraries";
import { NUM_RUNS } from "./fc";

function encode(text: string, encoding: "utf-8" | "utf-8-bom" | "utf-16le" | "windows-1252"): Uint8Array {
  if (encoding === "utf-8") return new TextEncoder().encode(text);
  if (encoding === "utf-8-bom") return new TextEncoder().encode(`\ufeff${text}`);
  if (encoding === "windows-1252") return encodeWindows1252(text);
  const out = new Uint8Array(2 + text.length * 2);
  out.set([0xff, 0xfe]);
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    out[2 + i * 2] = c & 0xff;
    out[3 + i * 2] = c >> 8;
  }
  return out;
}

const same = (a: string[][], b: string[][]): boolean => JSON.stringify(a) === JSON.stringify(b);

describe("P-CSV readCsv round-trip", () => {
  it("recovers any grid for every delimiter and encoding", () => {
    fc.assert(
      fc.property(fc.boolean().chain((ascii) => fc.tuple(fc.constant(ascii), csvGrid(ascii))), csvDelimiter, csvEncoding, ([, grid], delimiter, encoding) => {
        const text = Papa.unparse(grid, { delimiter, quotes: false, newline: "\r\n" });
        fc.pre(encoding !== "windows-1252" || isCp1252Representable(text));
        return same(readCsv(encode(text, encoding)).grid, grid);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
