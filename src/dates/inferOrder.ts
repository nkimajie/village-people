import { type DateOrder, numericTriple, parseDate, splitTime, type NumericTriple } from "./parseDate";

export interface OrderInference {
  order: DateOrder;
  /** True when the choice came from the country prior: rows get `date-ambiguous`, the statement `date_order_assumed`. */
  assumed: boolean;
}

/** Country prior for ambiguous columns: US → MDY, everything else → DMY. */
export function priorOrder(country: string | null): DateOrder {
  return country === "US" ? "MDY" : "DMY";
}

function inversions(dates: readonly string[]): number {
  let asc = 0;
  let desc = 0;
  for (let i = 1; i < dates.length; i += 1) {
    const prev = dates[i - 1] ?? "";
    const cur = dates[i] ?? "";
    if (cur < prev) asc += 1;
    if (cur > prev) desc += 1;
  }
  return Math.min(asc, desc);
}

function inversionsFor(values: readonly string[], order: DateOrder): number | null {
  const parsed: string[] = [];
  for (const v of values) {
    const d = parseDate(v, order);
    if (d === null) return null;
    parsed.push(d.date);
  }
  return inversions(parsed);
}

/** Infers the date order of a whole column, once per column and never per row (Part 2 §5.11.1). */
export function inferOrder(values: readonly string[], country: string | null): OrderInference {
  const triples: NumericTriple[] = [];
  for (const v of values) {
    const t = numericTriple(splitTime(v)?.datePart ?? "");
    if (t !== null) triples.push(t);
  }
  if (triples.length === 0) return { order: priorOrder(country), assumed: false };
  if (triples.some((t) => t.digits[0] === 4)) return { order: "YMD", assumed: false };
  const p1Big = triples.some((t) => t.parts[0] > 12);
  const p2Big = triples.some((t) => t.parts[1] > 12);
  if (p1Big && !p2Big) return { order: "DMY", assumed: false };
  if (p2Big && !p1Big) return { order: "MDY", assumed: false };

  const dmy = inversionsFor(values, "DMY");
  const mdy = inversionsFor(values, "MDY");
  if (dmy !== null && mdy === null) return { order: "DMY", assumed: false };
  if (mdy !== null && dmy === null) return { order: "MDY", assumed: false };
  if (dmy !== null && mdy !== null && dmy !== mdy) return { order: dmy < mdy ? "DMY" : "MDY", assumed: false };
  return { order: priorOrder(country), assumed: true };
}
