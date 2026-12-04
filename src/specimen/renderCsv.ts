import { presentedRows } from "./generate";
import { SPECIMEN_WATERMARK, type LayoutDef, type SpecimenLedger } from "./types";

export type CsvEncoding = "utf-8" | "utf-8-bom" | "utf-16le" | "windows-1252";

export interface CsvOptions {
  encoding?: CsvEncoding;
  delimiter?: "," | ";" | "\t";
  /** Swap the debit and credit header labels (the `lantern-mfb-swapped.csv` variant). */
  swapDebitCredit?: boolean;
  /** Replace the headers (the `unknown-layout.csv` variant). */
  headers?: readonly string[];
}

const needsQuote = (cell: string, delimiter: string): boolean => cell.includes(delimiter) || /["\r\n]/.test(cell);
const quote = (cell: string, delimiter: string): string => (needsQuote(cell, delimiter) ? `"${cell.replace(/"/g, '""')}"` : cell);

/** windows-1252 bytes 0x80–0x9F that differ from Latin-1. */
const CP1252_EXTRA: Readonly<Record<string, number>> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b,
  "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99,
  "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

export function encodeWindows1252(text: string): Uint8Array {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0x3f;
    const extra = CP1252_EXTRA[ch];
    if (extra !== undefined) out.push(extra);
    else if (code < 0x80 || (code >= 0xa0 && code <= 0xff)) out.push(code);
    else if (ch === "₦") out.push(0x4e);
    else out.push(0x3f);
  }
  return Uint8Array.from(out);
}

function encode(text: string, encoding: CsvEncoding): Uint8Array {
  switch (encoding) {
    case "utf-8":
      return new TextEncoder().encode(text);
    case "utf-8-bom":
      return new TextEncoder().encode(`\ufeff${text}`);
    case "utf-16le": {
      const out = new Uint8Array(2 + text.length * 2);
      out[0] = 0xff;
      out[1] = 0xfe;
      for (let i = 0; i < text.length; i += 1) {
        const c = text.charCodeAt(i);
        out[2 + i * 2] = c & 0xff;
        out[3 + i * 2] = c >> 8;
      }
      return out;
    }
    case "windows-1252":
      return encodeWindows1252(text);
  }
}

/** The CSV text: watermark metadata row, title row, header row, data rows in the layout's order. */
export function csvText(ledger: SpecimenLedger, layout: LayoutDef, opts: CsvOptions = {}): string {
  const delimiter = opts.delimiter ?? layout.delimiter;
  let headers = [...(opts.headers ?? layout.headers)];
  if (opts.swapDebitCredit === true) {
    headers = headers.map((h) => (/^debit/i.test(h) ? h.replace(/debit/i, "Credit") : /^credit/i.test(h) ? h.replace(/credit/i, "Debit") : h));
  }
  const lines = [`# ${SPECIMEN_WATERMARK}`, quote(layout.title, delimiter), headers.map((h) => quote(h, delimiter)).join(delimiter)];
  for (const row of presentedRows(ledger, layout.rowOrder)) lines.push(layout.cells(row).map((c) => quote(c, delimiter)).join(delimiter));
  return `${lines.join("\r\n")}\r\n`;
}

export function renderCsv(ledger: SpecimenLedger, layout: LayoutDef, opts: CsvOptions = {}): Uint8Array {
  return encode(csvText(ledger, layout, opts), opts.encoding ?? "utf-8");
}
