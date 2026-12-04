import { describe, expect, it } from "vitest";
import {
  currencyDigits,
  formatDate,
  formatHour,
  formatMoney,
  formatMonth,
  formatNumber,
  formatPercent,
  formatRelativeMonth,
  formatTime,
  minorToDecimalString,
} from "@/i18n/format";

// Intl output can contain narrow no-break spaces; normalise them for readable assertions.
const n = (s: string): string => s.replace(/[\u00a0\u202f]/g, " ");

describe("minorToDecimalString", () => {
  it.each([
    [123456n, 2, "1234.56"],
    [5n, 2, "0.05"],
    [-5n, 2, "-0.05"],
    [0n, 2, "0.00"],
    [1500n, 0, "1500"],
    [1234n, 3, "1.234"],
    [99999999999999999999n, 2, "999999999999999999.99"],
  ])("%s with %s digits → %s", (minor, digits, out) => {
    expect(minorToDecimalString(minor, digits)).toBe(out);
  });
});

describe("currencyDigits", () => {
  it("knows common currencies", () => {
    expect(currencyDigits("NGN")).toBe(2);
    expect(currencyDigits("EUR")).toBe(2);
    expect(currencyDigits("JPY")).toBe(0);
    expect(currencyDigits("KWD")).toBe(3);
  });
});

describe("formatMoney", () => {
  it("formats EUR in en and pt-PT", () => {
    expect(n(formatMoney({ amountMinor: 123456, currency: "EUR" }, "en"))).toBe("€1,234.56");
    expect(n(formatMoney({ amountMinor: 123456, currency: "EUR" }, "pt-PT"))).toBe("1234,56 €");
  });

  it("places ₦ before the amount in en and pcm, after in pt-PT", () => {
    expect(n(formatMoney({ amountMinor: 500000, currency: "NGN" }, "en"))).toBe("₦5,000.00");
    expect(n(formatMoney({ amountMinor: 500000, currency: "NGN" }, "pcm"))).toBe("₦5,000.00");
    expect(n(formatMoney({ amountMinor: 500000, currency: "NGN" }, "pt-PT"))).toBe("5000,00 ₦");
  });

  it("uses the amount's own currency, never the locale's", () => {
    expect(n(formatMoney({ amountMinor: 2000, currency: "GBP" }, "pt-PT"))).toBe("20,00 £");
    expect(n(formatMoney({ amountMinor: 2000, currency: "USD" }, "en"))).toBe("$20.00");
  });

  it("trims zero minor digits on request only", () => {
    expect(n(formatMoney({ amountMinor: 500000, currency: "NGN" }, "en", { trimZeroMinor: true }))).toBe("₦5,000");
    expect(n(formatMoney({ amountMinor: 500050, currency: "NGN" }, "en", { trimZeroMinor: true }))).toBe("₦5,000.50");
  });

  it("handles negatives, signs and zero-digit currencies", () => {
    expect(n(formatMoney({ amountMinor: -1050, currency: "EUR" }, "en"))).toBe("-€10.50");
    expect(n(formatMoney({ amountMinor: 1050, currency: "EUR" }, "en", { signed: true }))).toBe("+€10.50");
    expect(n(formatMoney({ amountMinor: 1500, currency: "JPY" }, "en"))).toBe("¥1,500");
  });

  it("formats huge amounts exactly", () => {
    expect(n(formatMoney({ amountMinor: 123456789012345678n, currency: "NGN" }, "en"))).toBe("₦1,234,567,890,123,456.78");
  });

  it("rejects unsafe number amounts", () => {
    expect(() => formatMoney({ amountMinor: 1.5, currency: "EUR" }, "en")).toThrow(RangeError);
  });

  it("supports compact notation", () => {
    expect(n(formatMoney({ amountMinor: 123000000, currency: "NGN" }, "en", { compact: true }))).toBe("₦1.2M");
  });
});

describe("formatPercent", () => {
  it("formats basis points", () => {
    expect(n(formatPercent(375, "en"))).toBe("3.8%");
    expect(n(formatPercent(375, "pt-PT"))).toBe("3,8%");
    expect(n(formatPercent(375, "en", 2))).toBe("3.75%");
    expect(n(formatPercent(10_000n, "en"))).toBe("100%");
  });
});

describe("dates and times", () => {
  it("formats plain dates without shifting the day", () => {
    expect(formatDate("2026-03-01", "en")).toBe("1 Mar 2026");
    expect(formatDate("2026-03-01", "pt-PT")).toBe("1/03/2026");
    expect(formatDate("2026-12-31", "en", { style: "short" })).toBe("31 Dec");
  });

  it("formats long dates in Portuguese", () => {
    expect(formatDate("2026-03-02", "pt-PT", { style: "long" })).toBe("segunda-feira, 2 de março de 2026");
  });

  it("formats times in the requested zone", () => {
    const d = new Date("2026-03-01T23:15:00Z");
    expect(formatTime(d, "pt-PT", "UTC")).toBe("23:15");
    // ICU uses a 24-hour clock for en-NG.
    expect(formatTime(d, "en", "Africa/Lagos")).toBe("0:15");
  });

  it("formats hours for curfew labels", () => {
    expect(formatHour(23, "pt-PT")).toBe("23:00");
    expect(formatHour(4, "en")).toBe("4:00");
  });

  it("formats months and relative months", () => {
    expect(formatMonth("2026-03", "en")).toBe("March 2026");
    expect(formatMonth("2026-03", "pt-PT")).toBe("março de 2026");
    expect(() => formatMonth("nope", "en")).toThrow(RangeError);
    expect(formatRelativeMonth(-1, "en")).toBe("last month");
    expect(formatRelativeMonth(0, "pt-PT")).toBe("este mês");
  });

  it("formats plain numbers", () => {
    expect(formatNumber(12345, "en")).toBe("12,345");
    expect(n(formatNumber(12345, "pt-PT"))).toBe("12 345");
  });
});
