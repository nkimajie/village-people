import { EN_SHORT, monthFromName, PT_SHORT } from "./months";

export type DateOrder = "DMY" | "MDY" | "YMD";
export type TimePrecision = "second" | "minute" | "date";

export interface ParsedDate {
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" or "HH:mm:ss", null when the cell has no time. */
  time: string | null;
  precision: TimePrecision;
}

const pad = (n: number): string => String(n).padStart(2, "0");

export function isValidYmd(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Two-digit years: YY < 70 → 20YY, else 19YY. */
export function expandYear(y: number, digits: number): number {
  if (digits !== 2) return y;
  return y < 70 ? 2000 + y : 1900 + y;
}

const toIso = (y: number, m: number, d: number): string | null => (isValidYmd(y, m, d) ? `${String(y)}-${pad(m)}-${pad(d)}` : null);

// A zone suffix (Z, +01:00) is only accepted after a time, so "01-03-2026" never loses its year.
const TIME_RE = /^(.*?)(?:[T\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([AaPp][Mm])?\s*(?:Z|[+-]\d{2}:?\d{2})?)?$/;

/** Splits an optional time-of-day off the end of a cell. */
export function splitTime(raw: string): { datePart: string; time: string | null; precision: TimePrecision } | null {
  const m = TIME_RE.exec(raw.trim());
  if (m === null) return null;
  const datePart = (m[1] ?? "").trim();
  if (m[2] === undefined) return { datePart, time: null, precision: "date" };
  let h = Number(m[2]);
  const min = Number(m[3]);
  const sec = m[4] === undefined ? null : Number(m[4]);
  const ampm = m[5]?.toUpperCase();
  if (ampm !== undefined) {
    if (h < 1 || h > 12) return null;
    if (ampm === "AM" && h === 12) h = 0;
    if (ampm === "PM" && h !== 12) h += 12;
  }
  if (h > 23 || min > 59 || (sec !== null && sec > 59)) return null;
  const time = sec === null ? `${pad(h)}:${pad(min)}` : `${pad(h)}:${pad(min)}:${pad(sec)}`;
  return { datePart, time, precision: sec === null ? "minute" : "second" };
}

export interface NumericTriple {
  parts: [number, number, number];
  digits: [number, number, number];
}

/** Numeric triple of a date cell without month names, or null. */
export function numericTriple(datePart: string): NumericTriple | null {
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(datePart);
  if (compact !== null) {
    return { parts: [Number(compact[1]), Number(compact[2]), Number(compact[3])], digits: [4, 2, 2] };
  }
  const m = /^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})$/.exec(datePart);
  if (m === null) return null;
  const a = m[1] ?? "";
  const b = m[2] ?? "";
  const c = m[3] ?? "";
  return { parts: [Number(a), Number(b), Number(c)], digits: [a.length, b.length, c.length] };
}

const NAMED_DMY = /^(\d{1,2})(?:[\s/.-]+|\s+de\s+)(\p{L}{3,12}\.?)(?:[\s/.,-]+|\s+de\s+)(\d{2}|\d{4})$/iu;
const NAMED_MDY = /^(\p{L}{3,12}\.?)(?:\s+|[/.-])(\d{1,2})(?:,?\s+|[/.-])(\d{2}|\d{4})$/iu;
const NAMED_YMD = /^(\d{4})[\s/.-](\p{L}{3,12}\.?)[\s/.-](\d{1,2})$/iu;

function parseNamed(datePart: string): string | null {
  let m = NAMED_DMY.exec(datePart);
  if (m !== null) {
    const month = monthFromName(m[2] ?? "");
    if (month === null) return null;
    const y = m[3] ?? "";
    return toIso(expandYear(Number(y), y.length), month, Number(m[1]));
  }
  m = NAMED_YMD.exec(datePart);
  if (m !== null) {
    const month = monthFromName(m[2] ?? "");
    return month === null ? null : toIso(Number(m[1]), month, Number(m[3]));
  }
  m = NAMED_MDY.exec(datePart);
  if (m !== null) {
    const month = monthFromName(m[1] ?? "");
    if (month === null) return null;
    const y = m[3] ?? "";
    return toIso(expandYear(Number(y), y.length), month, Number(m[2]));
  }
  return null;
}

/** Parses one cell with the column's date order. Returns null when it is not a valid date. */
export function parseDate(raw: string, order: DateOrder): ParsedDate | null {
  const split = splitTime(raw);
  if (split === null || split.datePart === "") return null;
  const named = parseNamed(split.datePart);
  if (named !== null) return { date: named, time: split.time, precision: split.precision };
  const triple = numericTriple(split.datePart);
  if (triple === null) return null;
  const [p1, p2, p3] = triple.parts;
  const [d1, , d3] = triple.digits;
  let iso: string | null;
  if (d1 === 4) iso = toIso(p1, p2, p3);
  else if (order === "YMD") iso = d3 === 4 ? null : toIso(expandYear(p1, d1), p2, p3);
  else if (order === "DMY") iso = toIso(expandYear(p3, d3), p2, p1);
  else iso = toIso(expandYear(p3, d3), p1, p2);
  return iso === null ? null : { date: iso, time: split.time, precision: split.precision };
}

export type DateSeparator = "/" | "-" | ".";
export type MonthStyle = "numeric" | "en-short" | "pt-short";

/** Formats an ISO date as a bank would print it. Used by specimens and the P-DATE round-trip. */
export function formatDateAs(iso: string, order: DateOrder, sep: DateSeparator, monthStyle: MonthStyle): string {
  const [y = "", m = "", d = ""] = iso.split("-");
  const names = monthStyle === "en-short" ? EN_SHORT : PT_SHORT;
  const month = monthStyle === "numeric" ? m : (names[Number(m) - 1] ?? "");
  if (order === "YMD") return [y, month, d].join(sep);
  if (order === "DMY") return [d, month, y].join(sep);
  return [month, d, y].join(sep);
}

/** A time of exactly midnight on every row means "no time", because many exports pad midnight. */
export function normaliseMidnightPadding(rows: readonly ParsedDate[]): ParsedDate[] {
  const allMidnight = rows.length > 0 && rows.every((r) => r.time === "00:00:00" || r.time === "00:00");
  return allMidnight ? rows.map((r) => ({ ...r, time: null, precision: "date" as const })) : [...rows];
}
