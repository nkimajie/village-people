import { mulRatio } from "@/money/minor";

export interface AnalysisWindow {
  from: string;
  to: string;
  days: number;
}

const DAY_MS = 86_400_000;
const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

/** Whole days from a to b (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b) - toUtc(a)) / DAY_MS);
}

export function addDays(iso: string, n: number): string {
  return new Date(toUtc(iso) + n * DAY_MS).toISOString().slice(0, 10);
}

/** [min, max] posted date, days = diff + 1 (Part 2 §6.2). Null for no dates. */
export function analysisWindow(dates: readonly string[]): AnalysisWindow | null {
  const first = dates[0];
  if (first === undefined) return null;
  let from = first;
  let to = first;
  for (const d of dates) {
    if (d < from) from = d;
    if (d > to) to = d;
  }
  return { from, to, days: daysBetween(from, to) + 1 };
}

/** Windows shorter than 20 days get reason.short_window and confidence × 0.8. */
export const SHORT_WINDOW_DAYS = 20;
export const isShortWindow = (w: AnalysisWindow): boolean => w.days < SHORT_WINDOW_DAYS;

/** total × 30.4375 / days with one half-even rounding (average Gregorian month). */
export function monthlyFromWindow(total: number, days: number): number {
  if (!Number.isInteger(days) || days <= 0) throw new RangeError("days must be a positive integer");
  return mulRatio(total, 304_375, days * 10_000);
}

/** "YYYY-MM" calendar month of an ISO date. */
export const calendarMonth = (iso: string): string => iso.slice(0, 7);

/** Every calendar month touched by the window, ascending. */
export function monthsInWindow(w: AnalysisWindow): string[] {
  const out: string[] = [];
  const end = calendarMonth(w.to);
  let y = Number(w.from.slice(0, 4));
  let m = Number(w.from.slice(5, 7));
  for (let guard = 0; guard < 1200; guard += 1) {
    const key = `${String(y)}-${String(m).padStart(2, "0")}`;
    out.push(key);
    if (key >= end) break;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

/** Hour of day (0–23) from "HH:mm[:ss]". */
export const hourOf = (time: string): number => Number(time.slice(0, 2));
