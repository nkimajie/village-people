import fc from "fast-check";
import { describe, it } from "vitest";
import { fingerprint, type FingerprintInput } from "@/domain/fingerprint";
import { digitRun, fingerprintField, fingerprintInput as input, word } from "./arbitraries";
import { NUM_RUNS } from "./fc";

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
      fc.asyncProperty(input, word, fingerprintField, async (i, narration, field) => {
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
