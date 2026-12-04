import fc from "fast-check";
import { describe, it } from "vitest";
import { inferOrder } from "@/dates/inferOrder";
import { formatDateAs, parseDate } from "@/dates/parseDate";
import { dateOrder as order, dayFirstOrMonthFirst, dateSeparator as sep, isoDate as isoDateIn, monthStyle } from "./arbitraries";

const isoDate = isoDateIn();
import { NUM_RUNS } from "./fc";

describe("P-DATE", () => {
  it("parseDate(formatDateAs(d)) = d for every order, separator and month style", () => {
    fc.assert(
      fc.property(isoDate, order, sep, monthStyle, (d, o, s, m) => parseDate(formatDateAs(d, o, s, m), o)?.date === d),
      { numRuns: NUM_RUNS },
    );
  });

  it("inferOrder finds the true order of any ledger with at least one day above 12", () => {
    fc.assert(
      fc.property(fc.array(isoDate, { minLength: 1, maxLength: 40 }), dayFirstOrMonthFirst, sep, (dates, o, s) => {
        const sorted = [...dates].sort();
        const withBigDay = sorted.some((d) => Number(d.slice(8, 10)) > 12) ? sorted : [...sorted, "2026-06-20"].sort();
        const values = withBigDay.map((d) => formatDateAs(d, o, s, "numeric"));
        return inferOrder(values, o === "DMY" ? "US" : "NG").order === o;
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
