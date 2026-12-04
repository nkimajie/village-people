import fc from "fast-check";
import type { FingerprintInput } from "@/domain/fingerprint";
import type { DateOrder, DateSeparator, MonthStyle } from "@/dates/parseDate";
import type { SignStyle } from "@/money/format";
import type { SeparatorStyle } from "@/money/parseAmount";

/** The single home of fast-check arbitraries (testing-pbt.md). */

export const isoDate = (min = "1990-01-01", max = "2069-12-31"): fc.Arbitrary<string> =>
  fc.date({ min: new Date(`${min}T00:00:00Z`), max: new Date(`${max}T00:00:00Z`), noInvalidDate: true }).map((d) => d.toISOString().slice(0, 10));

export const dateOrder = fc.constantFrom<DateOrder>("DMY", "MDY", "YMD");
export const dateSeparator = fc.constantFrom<DateSeparator>("/", "-", ".");
export const monthStyle = fc.constantFrom<MonthStyle>("numeric", "en-short", "pt-short");

export const SEPARATOR_STYLES: readonly SeparatorStyle[] = [
  { decimal: ".", thousands: "," },
  { decimal: ",", thousands: "." },
  { decimal: ",", thousands: " " },
  { decimal: ".", thousands: "'" },
  { decimal: ".", thousands: "" },
];
export const separatorStyle = fc.constantFrom(...SEPARATOR_STYLES);
export const signStyle = fc.constantFrom<SignStyle>("plain", "leading-minus", "trailing-minus", "parens", "dr", "cr");
export const exponent = fc.constantFrom(0, 2, 3);

export const ngnAmount = fc.integer({ min: -(10 ** 12), max: 10 ** 12 }).map((amountMinor) => ({ amountMinor, currency: "NGN" }));

export const decimalRate = fc.stringMatching(/^[1-9]\d{0,3}\.\d{1,6}$/);

export const fingerprintInput: fc.Arbitrary<FingerprintInput> = fc.record({
  bankId: fc.constantFrom("gtbank", "kuda", "revolut", "cgd"),
  maskedNumber: fc.option(fc.stringMatching(/^••\d{4}$/), { nil: null }),
  currency: fc.constantFrom("NGN", "EUR", "GBP", "USD"),
  postedDate: isoDate("2020-01-01", "2030-12-31"),
  direction: fc.constantFrom<"in" | "out">("in", "out"),
  amountMinor: fc.integer({ min: 1, max: 10_000_000_000 }),
});

export const word = fc.stringMatching(/^[A-Za-z]{2,10}$/);
export const digitRun = fc.stringMatching(/^[0-9]{6,14}$/);

export const dayFirstOrMonthFirst = fc.constantFrom<DateOrder>("DMY", "MDY");
export const fingerprintField = fc.constantFrom("amount", "date", "direction", "currency");
