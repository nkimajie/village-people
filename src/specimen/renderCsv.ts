import { encodeWindows1252 } from "@/ingest/csv/cp1252";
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

export { encodeWindows1252 };
