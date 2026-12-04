import fc from "fast-check";
import { describe, it } from "vitest";
import { add, allocate } from "@/money/minor";
import { convertMinor, parseRate } from "@/money/rational";
import { NUM_RUNS } from "./fc";

const amount = fc.integer({ min: -(10 ** 12), max: 10 ** 12 }).map((amountMinor) => ({ amountMinor, currency: "NGN" }));

describe("P-MONEY", () => {
  it("allocate sums exactly to the total", () => {
    fc.assert(
      fc.property(fc.integer({ min: -(10 ** 12), max: 10 ** 12 }), fc.array(fc.integer({ min: 0, max: 10_000 }), { minLength: 1, maxLength: 20 }), (total, weights) => {
        const parts = allocate(total, weights);
        return parts.length === weights.length && parts.reduce((a, b) => a + b, 0) === total;
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("convertMinor is monotonic in amount", () => {
    fc.assert(
      fc.property(
        // Bounded so every result stays a safe integer: 10^8 × 10^4 (rate) × 10^3 (exponent gap) < 2^53. Overflow is a unit test.
        fc.integer({ min: 0, max: 10 ** 8 }),
        fc.integer({ min: 0, max: 10 ** 8 }),
        fc.stringMatching(/^[1-9]\d{0,3}\.\d{1,6}$/),
        fc.constantFrom(0, 2, 3),
        fc.constantFrom(0, 2, 3),
        (a, b, rate, fromExp, toExp) => {
          const [lo, hi] = a <= b ? [a, b] : [b, a];
          const r = parseRate(rate);
          return convertMinor(lo, fromExp, toExp, r) <= convertMinor(hi, fromExp, toExp, r);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it("add is commutative and associative for one currency", () => {
    fc.assert(
      fc.property(amount, amount, amount, (x, y, z) => {
        const comm = add(x, y).amountMinor === add(y, x).amountMinor;
        const assoc = add(add(x, y), z).amountMinor === add(x, add(y, z)).amountMinor;
        return comm && assoc;
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
