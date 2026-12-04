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

/** Grid cells for P-CSV: printable Unicode including delimiters, quotes and newlines. No lone \r and no all-blank rows. */
const csvCell = (ascii1252: boolean): fc.Arbitrary<string> =>
  fc
    .array(
      fc.oneof(
        { weight: 6, arbitrary: ascii1252 ? fc.constantFrom("a", "b", "c", "X", "Y", "Z", "0", "1", "9", " ", ".", "-", "á", "é", "ç", "ã", "õ", "€", "—") : fc.string({ unit: "grapheme", minLength: 1, maxLength: 1 }) },
        { weight: 1, arbitrary: fc.constantFrom(",", ";", "\t", "|", '"', "\n") },
      ),
      { maxLength: 12 },
    )
    .map((parts) => parts.join("").replace(/\r/g, ""));

export const csvGrid = (ascii1252: boolean): fc.Arbitrary<string[][]> =>
  fc
    .integer({ min: 2, max: 12 })
    .chain((cols) =>
      fc.array(
        fc.array(csvCell(ascii1252), { minLength: cols, maxLength: cols }).filter((row) => row.some((c) => /[^\s"]/.test(c))),
        { minLength: 2, maxLength: 50 },
      ),
    );

export const csvDelimiter = fc.constantFrom<"," | ";" | "\t" | "|">(",", ";", "\t", "|");
export const csvEncoding = fc.constantFrom<"utf-8" | "utf-8-bom" | "utf-16le" | "windows-1252">("utf-8", "utf-8-bom", "utf-16le", "windows-1252");
