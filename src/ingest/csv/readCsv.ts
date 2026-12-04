import Papa from "papaparse";
import { decodeText, type TextEncoding } from "./decode";

export type Delimiter = "," | ";" | "\t" | "|";
export const DELIMITERS: readonly Delimiter[] = [",", ";", "\t", "|"];

export interface CsvGrid {
  grid: string[][];
  delimiter: string;
  encoding: TextEncoding;
}

export interface DelimiterGuess {
  delimiter: Delimiter;
  /** Share of non-empty lines whose delimiter count equals the most common count. */
  coverage: number;
  /** The most common count (fields − 1). */
  count: number;
}

/**
 * Picks the delimiter whose most common per-line count covers the most lines (quoted text removed first, so
 * comma decimals inside quotes and metadata rows do not mislead it). Null when no delimiter is consistent.
 */
export function guessDelimiter(text: string): DelimiterGuess | null {
  const lines = text
    .replace(/"(?:[^"]|"")*"/g, "")
    .split(/\r\n|\n|\r/)
    .filter((l) => l.trim() !== "")
    .slice(0, 200);
  if (lines.length < 2) return null;
  let best: DelimiterGuess | null = null;
  for (const d of DELIMITERS) {
    const counts = new Map<number, number>();
    for (const l of lines) {
      const n = l.split(d).length - 1;
      if (n > 0) counts.set(n, (counts.get(n) ?? 0) + 1);
    }
    for (const [count, lineCount] of counts) {
      if (lineCount < 2) continue;
      const coverage = lineCount / lines.length;
      if (best === null || coverage > best.coverage || (coverage === best.coverage && count > best.count)) best = { delimiter: d, coverage, count };
    }
  }
  return best !== null && best.coverage >= 0.6 ? best : null;
}

/** Parses already-decoded CSV text into a string grid. All values stay strings. */
export function parseCsvText(text: string): { grid: string[][]; delimiter: string } {
  const guess = guessDelimiter(text);
  const result = Papa.parse<string[]>(text, {
    delimiter: guess?.delimiter ?? "",
    delimitersToGuess: [...DELIMITERS],
    skipEmptyLines: "greedy",
    dynamicTyping: false,
    quoteChar: '"',
    header: false,
  });
  return { grid: result.data, delimiter: result.meta.delimiter };
}

/** Decodes bytes (BOM, UTF-8, windows-1252, mojibake repair) and parses them as CSV. */
export function readCsv(bytes: Uint8Array): CsvGrid {
  const { text, encoding } = decodeText(bytes);
  const { grid, delimiter } = parseCsvText(text);
  return { grid, delimiter, encoding };
}
