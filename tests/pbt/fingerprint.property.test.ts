import fc from "fast-check";
import { describe, it } from "vitest";
import { fingerprint, type FingerprintInput } from "@/domain/fingerprint";
import { NUM_RUNS } from "./fc";

const input = fc.record({
  bankId: fc.constantFrom("gtbank", "kuda", "revolut", "cgd"),
  maskedNumber: fc.option(fc.stringMatching(/^••\d{4}$/), { nil: null }),
  currency: fc.constantFrom("NGN", "EUR", "GBP", "USD"),
  postedDate: fc.date({ min: new Date("2020-01-01"), max: new Date("2030-12-31"), noInvalidDate: true }).map((d) => d.toISOString().slice(0, 10)),
  direction: fc.constantFrom<"in" | "out">("in", "out"),
  amountMinor: fc.integer({ min: 1, max: 10_000_000_000 }),
});
const word = fc.stringMatching(/^[A-Za-z]{2,10}$/);
const digitRun = fc.stringMatching(/^[0-9]{6,14}$/);

describe("P-FP fingerprint", () => {
  it("ignores changes to digit runs of 6 or more in the narration", async () => {
    await fc.assert(
      fc.asyncProperty(input, word, digitRun, digitRun, word, async (i, pre, refA, refB, post) => {
        return (await fingerprint(i, `${pre} ${refA} ${post}`)) === (await fingerprint(i, `${pre} ${refB} ${post}`));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("changes when amount, date, direction or currency changes", async () => {
    await fc.assert(
      fc.asyncProperty(input, word, fc.constantFrom("amount", "date", "direction", "currency"), async (i, narration, field) => {
        const changed: FingerprintInput = { ...i };
        if (field === "amount") changed.amountMinor = i.amountMinor + 1;
        if (field === "date") changed.postedDate = i.postedDate === "2031-01-01" ? "2031-01-02" : "2031-01-01";
        if (field === "direction") changed.direction = i.direction === "in" ? "out" : "in";
        if (field === "currency") changed.currency = i.currency === "NGN" ? "EUR" : "NGN";
        return (await fingerprint(i, narration)) !== (await fingerprint(changed, narration));
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
