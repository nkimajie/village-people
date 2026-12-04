import fc from "fast-check";
import { describe, it } from "vitest";
import { formatAmount, signOf } from "@/money/format";
import { parseAmount } from "@/money/parseAmount";
import { exponent, separatorStyle, signStyle } from "./arbitraries";
import { NUM_RUNS } from "./fc";

describe("P-AMT parseAmount round-trip", () => {
  it("recovers minor units and sign for every exponent, separator style and sign marker", () => {
    fc.assert(
      fc.property(
        exponent,
        fc.integer({ min: 0, max: 10 ** 13 }),
        separatorStyle,
        signStyle,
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
