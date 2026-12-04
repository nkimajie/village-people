import { decodeText, looksLikeText } from "./csv/decode";
import { guessDelimiter } from "./csv/readCsv";

export type SniffedType = "pdf" | "xlsx" | "xls" | "xls-html" | "csv" | "txt" | "unknown";

const HEAD_BYTES = 8192;
const ascii = (s: string): number[] => Array.from({ length: s.length }, (_, i) => s.charCodeAt(i));

function indexOf(bytes: Uint8Array, needle: readonly number[], from = 0, to = bytes.length): number {
  outer: for (let i = from; i <= Math.min(to, bytes.length) - needle.length; i += 1) {
    for (let j = 0; j < needle.length; j += 1) if (bytes[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

const PDF = ascii("%PDF-");
const ZIP = [0x50, 0x4b, 0x03, 0x04];
const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const XL_WORKBOOK = ascii("xl/workbook.xml");

const startsWith = (bytes: Uint8Array, sig: readonly number[]): boolean => sig.every((b, i) => bytes[i] === b);

/** True when one delimiter has a consistent count on most lines (see guessDelimiter). */
export function hasConsistentDelimiter(text: string): boolean {
  return guessDelimiter(text) !== null;
}

/** Detects the format from bytes only, never the extension or MIME type (Part 2 §5.3). */
export function sniff(bytes: Uint8Array): SniffedType {
  if (bytes.length === 0) return "unknown";
  if (startsWith(bytes, PDF) || indexOf(bytes, PDF, 0, 1024) !== -1) return "pdf";
  if (startsWith(bytes, ZIP)) return indexOf(bytes, XL_WORKBOOK) !== -1 ? "xlsx" : "unknown";
  if (startsWith(bytes, OLE)) return "xls";
  const { text } = decodeText(bytes.subarray(0, Math.min(bytes.length, HEAD_BYTES)));
  const head = text.replace(/^\ufeff/, "").trimStart().slice(0, 1024).toLowerCase();
  if (head.startsWith("<html") || head.startsWith("<!doctype html") || head.startsWith("<table")) return "xls-html";
  if (head.startsWith("<?xml") && head.includes("urn:schemas-microsoft-com:office:spreadsheet")) return "xls-html";
  if (!looksLikeText(text)) return "unknown";
  return hasConsistentDelimiter(text) ? "csv" : "txt";
}
