import fc from "fast-check";
import { describe, it } from "vitest";
import { formatAmount, signOf, type SignStyle } from "@/money/format";
import { parseAmount, type SeparatorStyle } from "@/money/parseAmount";
import { NUM_RUNS } from "./fc";

const STYLES: SeparatorStyle[] = [
  { decimal: ".", thousands: "," },
  { decimal: ",", thousands: "." },
  { decimal: ",", thousands: " " },
  { decimal: ".", thousands: "'" },
  { decimal: ".", thousands: "" },
];
const SIGNS: SignStyle[] = ["plain", "leading-minus", "trailing-minus", "parens", "dr", "cr"];

describe("P-AMT parseAmount round-trip", () => {
  it("recovers minor units and sign for every exponent, separator style and sign marker", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(0, 2, 3),
        fc.integer({ min: 0, max: 10 ** 13 }),
        fc.constantFrom(...STYLES),
        fc.constantFrom(...SIGNS),
        (exp, minor, style, sign) => {
          const parsed = parseAmount(formatAmount(minor, exp, style, sign), style, exp);
          const expected = signOf(sign);
          return parsed !== null && parsed.minor === minor && parsed.negative === expected.negative && parsed.drcr === expected.drcr && !parsed.repaired;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});
