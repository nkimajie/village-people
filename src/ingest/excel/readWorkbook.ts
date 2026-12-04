import * as XLSX from "xlsx";
import { parseAmount, type SeparatorStyle } from "@/money/parseAmount";
import { parseDate } from "@/dates/parseDate";

export interface AccountHints {
  /** Last four digits only. */
  maskedNumber: string | null;
  currency: string | null;
  /** Kept on device only; used for redaction matching. */
  holderName: string | null;
}

export interface ReadSheet {
  name: string;
  /** Formatted text of every non-blank row; Excel date serials are replaced by ISO dates. */
  grid: string[][];
  /** Original 0-based row index of each grid row. */
  sourceRows: number[];
  /** How many rows hold both a date-like and an amount-like cell. */
  score: number;
}

export interface Workbook {
  sheets: ReadSheet[];
  hints: AccountHints;
}

const EN: SeparatorStyle = { decimal: ".", thousands: "," };
const PT: SeparatorStyle = { decimal: ",", thousands: "." };
const pad = (n: number): string => String(n).padStart(2, "0");

/** The two SheetJS format helpers used here (SheetJS types XLSX.SSF as any). */
interface Ssf {
  is_date(format: string): boolean;
  parse_date_code(value: number, opts: { date1904: boolean }): { y: number; m: number; d: number };
}
const SSF = XLSX.SSF as Ssf;

const dateLike = (s: string): boolean => parseDate(s, "DMY") !== null || parseDate(s, "MDY") !== null;
const amountLike = (s: string): boolean => /\d/.test(s) && /[.,]\d{2}\b/.test(s) && (parseAmount(s, EN, 2) !== null || parseAmount(s, PT, 2) !== null);

export function scoreGrid(grid: readonly string[][]): number {
  return grid.filter((row) => row.some(dateLike) && row.some((c) => !dateLike(c) && amountLike(c))).length;
}

function cellText(cell: XLSX.CellObject | undefined, date1904: boolean): string {
  if (cell === undefined) return "";
  if (cell.t === "n" && typeof cell.v === "number" && typeof cell.z === "string" && SSF.is_date(cell.z)) {
    const d = SSF.parse_date_code(cell.v, { date1904 });
    return `${String(d.y)}-${pad(d.m)}-${pad(d.d)}`;
  }
  const raw = cell.v;
  const text = cell.w ?? (raw === undefined ? "" : raw instanceof Date ? raw.toISOString().slice(0, 10) : String(raw));
  return text.replace(/[\u00a0\u202f]/g, " ").trim();
}

/** Copies a merged range's top-left value into every covered cell, but only in header rows. */
function expandMerges(rows: string[][], merges: readonly XLSX.Range[], headerRowLimit: number): void {
  for (const m of merges) {
    if (m.s.r > headerRowLimit) continue;
    const value = rows[m.s.r]?.[m.s.c] ?? "";
    for (let r = m.s.r; r <= Math.min(m.e.r, headerRowLimit); r += 1) {
      const row = rows[r];
      if (row === undefined) continue;
      for (let c = m.s.c; c <= m.e.c; c += 1) row[c] = value;
    }
  }
}

/** Account hints from leading title rows: masked number (last 4), currency code, holder name. */
export function scanHints(rows: readonly string[][]): AccountHints {
  const hints: AccountHints = { maskedNumber: null, currency: null, holderName: null };
  const flat = rows.slice(0, 15).map((r) => r.filter((c) => c !== ""));
  for (const [i, cells] of flat.entries()) {
    const line = cells.join(" ");
    const acct = /\b\d{6,}(\d{4})\b/.exec(line);
    if (hints.maskedNumber === null && acct?.[1] !== undefined) hints.maskedNumber = `••${acct[1]}`;
    const cur = /\b(NGN|EUR|GBP|USD)\b/.exec(line);
    if (hints.currency === null && cur?.[1] !== undefined) hints.currency = cur[1];
    const label = /^(account name|nome|titular|account holder)\s*:?\s*(.*)$/i.exec(line);
    if (hints.holderName === null && label !== null) {
      const sameLine = (label[2] ?? "").trim();
      hints.holderName = sameLine !== "" ? sameLine : (flat[i + 1]?.join(" ").trim() ?? null);
    }
  }
  return hints;
}

/** Reads xlsx, xls and HTML-as-xls bytes into string grids, choosing the transaction sheet(s) (Part 2 §5.5–5.6). */
export function readWorkbook(bytes: Uint8Array): Workbook {
  const wb = XLSX.read(bytes, { type: "array", cellDates: false, cellNF: true, cellText: true, raw: false, dense: true, WTF: false });
  const date1904 = wb.Workbook?.WBProps?.date1904 === true;
  const read: ReadSheet[] = [];
  let hints: AccountHints = { maskedNumber: null, currency: null, holderName: null };
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (ws === undefined) continue;
    const dense = (ws["!data"] ?? []) as (XLSX.CellObject[] | undefined)[];
    const rows = dense.map((row) => (row ?? []).map((cell) => cellText(cell, date1904)));
    const headerLimit = rows.findIndex((r) => r.some(dateLike));
    expandMerges(rows, ws["!merges"] ?? [], headerLimit === -1 ? rows.length : Math.max(0, headerLimit - 1));
    const grid: string[][] = [];
    const sourceRows: number[] = [];
    rows.forEach((r, i) => {
      if (r.some((c) => c !== "")) {
        grid.push(r);
        sourceRows.push(i);
      }
    });
    const width = Math.max(0, ...grid.map((r) => r.length));
    for (const r of grid) while (r.length < width) r.push("");
    read.push({ name, grid, sourceRows, score: scoreGrid(grid) });
    if (hints.maskedNumber === null && hints.currency === null) hints = scanHints(grid);
  }
  const best = Math.max(0, ...read.map((s) => s.score));
  const sheets = best === 0 ? read.slice(0, 1) : read.filter((s) => s.score >= best * 0.5).sort((a, b) => b.score - a.score);
  return { sheets, hints };
}
