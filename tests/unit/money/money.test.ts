import { describe, expect, it } from "vitest";
import { isCurrencyCode, isSupportedFx, minorExponent } from "@/money/currency";
import { formatAmount } from "@/money/format";
import { add, allocate, divRound, MoneyError, mulRatio, negate, roundDiv, sub, sum, sumMinor } from "@/money/minor";
import { cleanAmountText, inferSeparators, parseAmount, type SeparatorStyle } from "@/money/parseAmount";
import { compareRates, convertMinor, impliedRate, parseRate, rateToString, spreadBps } from "@/money/rational";

const EN: SeparatorStyle = { decimal: ".", thousands: "," };
const PT: SeparatorStyle = { decimal: ",", thousands: "." };
const FR: SeparatorStyle = { decimal: ",", thousands: " " };
const CH: SeparatorStyle = { decimal: ".", thousands: "'" };
const NONE: SeparatorStyle = { decimal: ".", thousands: "" };

describe("currency", () => {
  it("has fixed exponents", () => {
    expect(minorExponent("NGN")).toBe(2);
    expect(minorExponent("JPY")).toBe(0);
    expect(minorExponent("KWD")).toBe(3);
    expect(minorExponent("CHF")).toBe(2);
    expect(() => minorExponent("ZZZ1")).toThrow(RangeError);
  });

  it("validates codes and the FX set", () => {
    expect(isCurrencyCode("EUR")).toBe(true);
    expect(isCurrencyCode("eur")).toBe(false);
    expect(isSupportedFx("GHS")).toBe(true);
    expect(isSupportedFx("JPY")).toBe(false);
  });
});

describe("minor-unit maths", () => {
  const ngn = (n: number) => ({ amountMinor: n, currency: "NGN" });

  it("adds, subtracts and sums one currency", () => {
    expect(add(ngn(5), ngn(7))).toEqual(ngn(12));
    expect(sub(ngn(5), ngn(7))).toEqual(ngn(-2));
    expect(sum([ngn(1), ngn(2), ngn(3)], "NGN")).toEqual(ngn(6));
    expect(sumMinor([1, 2, 3])).toBe(6);
    expect(negate(ngn(5))).toEqual(ngn(-5));
  });

  it("refuses mixed currencies, floats and overflow", () => {
    expect(() => add(ngn(1), { amountMinor: 1, currency: "EUR" })).toThrow(MoneyError);
    expect(() => add(ngn(1.5), ngn(1))).toThrow(MoneyError);
    expect(() => add(ngn(Number.MAX_SAFE_INTEGER), ngn(1))).toThrow(MoneyError);
  });

  it.each([
    [5n, 2n, "half-even", 2n],
    [7n, 2n, "half-even", 4n],
    [-5n, 2n, "half-even", -2n],
    [5n, 2n, "half-up", 3n],
    [-5n, 2n, "half-up", -3n],
    [7n, 3n, "floor", 2n],
    [-7n, 3n, "floor", -3n],
    [7n, 3n, "ceil", 3n],
    [10n, 4n, "half-even", 2n],
    [11n, 4n, "half-even", 3n],
    [9n, -2n, "half-even", -4n],
  ] as const)("roundDiv(%s, %s, %s) = %s", (n, d, mode, out) => {
    expect(roundDiv(n, d, mode)).toBe(out);
  });

  it("multiplies by ratios exactly (7.5% VAT on ₦50.00)", () => {
    expect(mulRatio(5000, 75, 1000)).toBe(375);
    expect(mulRatio(1, 1, 2)).toBe(0);
    expect(mulRatio(3, 1, 2)).toBe(2);
    expect(divRound(1000, 3)).toBe(333);
    expect(() => divRound(1, 0)).toThrow(MoneyError);
  });

  it("allocates with largest remainders", () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocate(-100, [1, 1, 1])).toEqual([-34, -33, -33]);
    expect(allocate(10, [0, 0])).toEqual([10, 0]);
    expect(allocate(5, [])).toEqual([]);
    expect(() => allocate(5, [1.5])).toThrow(MoneyError);
  });
});

describe("rates", () => {
  it("parses and prints decimal rates exactly", () => {
    expect(parseRate("1712.4500")).toEqual({ num: 17124500n, den: 10000n });
    expect(rateToString(parseRate("1712.45"))).toBe("1712.4500");
    expect(rateToString({ num: 2n, den: 3n }, 2)).toBe("0.67");
    expect(() => parseRate("-1")).toThrow(RangeError);
    expect(() => parseRate("1e5")).toThrow(RangeError);
  });

  it("converts €200.00 to naira at 1712.45", () => {
    expect(convertMinor(20000, 2, 2, parseRate("1712.45"))).toBe(34249000);
    expect(convertMinor(1500, 0, 2, parseRate("0.0065"))).toBe(975);
  });

  it("computes implied rates and spreads", () => {
    const implied = impliedRate(20000, 2, 33000000, 2);
    expect(rateToString(implied)).toBe("1650.0000");
    expect(spreadBps(parseRate("1712.45"), implied)).toBe(365);
    expect(spreadBps(parseRate("1000"), parseRate("1100"))).toBe(0);
    expect(compareRates(parseRate("1.5"), parseRate("1.50"))).toBe(0);
    expect(compareRates(parseRate("1.4"), parseRate("1.5"))).toBe(-1);
  });
});

describe("parseAmount shape table", () => {
  const cases: [string, SeparatorStyle, number, number, boolean, "DR" | "CR" | null][] = [
    ["1,234.56", EN, 2, 123456, false, null],
    ["1.234,56", PT, 2, 123456, false, null],
    ["1 234,56", FR, 2, 123456, false, null],
    ["1'234.56", CH, 2, 123456, false, null],
    ["1234.56", NONE, 2, 123456, false, null],
    ["₦1,234.56", EN, 2, 123456, false, null],
    ["N1,234.56", EN, 2, 123456, false, null],
    ["NGN 1,234.56", EN, 2, 123456, false, null],
    ["€ 1.234,56", PT, 2, 123456, false, null],
    ["1.234,56 €", PT, 2, 123456, false, null],
    ["EUR 1.234,56", PT, 2, 123456, false, null],
    ["£12.00", EN, 2, 1200, false, null],
    ["GBP 12.00", EN, 2, 1200, false, null],
    ["$9.99", EN, 2, 999, false, null],
    ["US$9.99", EN, 2, 999, false, null],
    ["USD 9.99", EN, 2, 999, false, null],
    ["CHF 9.99", EN, 2, 999, false, null],
    ["-1,234.56", EN, 2, 123456, true, null],
    ["−1,234.56", EN, 2, 123456, true, null],
    ["1,234.56-", EN, 2, 123456, true, null],
    ["(1,234.56)", EN, 2, 123456, true, null],
    ["-₦50.00", EN, 2, 5000, true, null],
    ["₦-50.00", EN, 2, 5000, true, null],
    ["+50.00", EN, 2, 5000, false, null],
    ["1,234.56 DR", EN, 2, 123456, false, "DR"],
    ["1,234.56 CR", EN, 2, 123456, false, "CR"],
    ["1,234.56Dr", EN, 2, 123456, false, "DR"],
    ["1,234.56Cr", EN, 2, 123456, false, "CR"],
    ["DR 1,234.56", EN, 2, 123456, false, "DR"],
    ["CR 1,234.56", EN, 2, 123456, false, "CR"],
    ["1,234.56 D", EN, 2, 123456, false, "DR"],
    ["1,234.56 C", EN, 2, 123456, false, "CR"],
    ["50.00 Db", EN, 2, 5000, false, "DR"],
    ["50.00 Cd", EN, 2, 5000, false, "CR"],
    ["50.00 Deb", EN, 2, 5000, false, "DR"],
    ["50.00 Cred", EN, 2, 5000, false, "CR"],
    ["0.00", EN, 2, 0, false, null],
    ["0", EN, 2, 0, false, null],
    [".5", EN, 2, 50, false, null],
    ["5.", EN, 2, 500, false, null],
    ["5", EN, 2, 500, false, null],
    ["50", EN, 0, 50, false, null],
    ["1,500", EN, 0, 1500, false, null],
    ["1.500", PT, 0, 1500, false, null],
    ["1,234.567", EN, 3, 1234567, false, null],
    ["1.234,567", PT, 3, 1234567, false, null],
    ["12,345,678.90", EN, 2, 1234567890, false, null],
    ["12.345.678,90", PT, 2, 1234567890, false, null],
    ["12 345 678,90", FR, 2, 1234567890, false, null],
    ["1\u00a0234,56", FR, 2, 123456, false, null],
    ["1\u202f234,56", FR, 2, 123456, false, null],
    ["  1,234.56  ", EN, 2, 123456, false, null],
    ["1234,56", { decimal: ",", thousands: "" }, 2, 123456, false, null],
    ["99999999999.99", NONE, 2, 9999999999999, false, null],
    ["(50.00) DR", EN, 2, 5000, true, "DR"],
    ["1,234.565", EN, 2, 123456, false, null],
    ["1,234.575", EN, 2, 123458, false, null],
    ["1,234.5651", EN, 2, 123457, false, null],
    ["Kz 100,00", { decimal: ",", thousands: "." }, 2, 10000, false, null],
    ["R$ 10,00", { decimal: ",", thousands: "." }, 2, 1000, false, null],
  ];

  it("has at least 60 shapes", () => {
    expect(cases.length).toBeGreaterThanOrEqual(60);
  });

  it.each(cases)("%s → %s minor", (raw, style, exp, minor, negative, drcr) => {
    const r = parseAmount(raw, style, exp);
    expect(r).not.toBeNull();
    expect(r?.minor).toBe(minor);
    expect(r?.negative).toBe(negative);
    expect(r?.drcr).toBe(drcr);
  });

  it("flags rounded extra fractional digits and irregular grouping as repaired", () => {
    expect(parseAmount("1,234.565", EN, 2)?.repaired).toBe(true);
    expect(parseAmount("12,34.56", EN, 2)?.repaired).toBe(true);
    expect(parseAmount("1,234.56", EN, 2)?.repaired).toBe(false);
  });

  it.each(["", "abc", "-", "()", "1.2.3", "12a.00", "1,234,56", "--5", "₦", "N/A", "5 5"])("rejects %j", (raw) => {
    expect(parseAmount(raw, EN, 2)).toBeNull();
  });

  it("rejects amounts beyond safe integers", () => {
    expect(parseAmount("999999999999999999.99", NONE, 2)).toBeNull();
  });

  it("cleans currency tokens without eating DR/CR", () => {
    expect(cleanAmountText("₦ 1,000.00 DR")).toBe("1,000.00 DR");
  });
});

describe("inferSeparators", () => {
  it.each([
    [["1,234.56", "12.00", "999.99"], 2, EN],
    [["1.234,56", "12,00", "999,99"], 2, PT],
    [["12,00", "5,50", "100,10"], 2, { decimal: ",", thousands: "" }],
    [["12.00", "5.50"], 2, { decimal: ".", thousands: "" }],
    [["1,500", "12,000", "500"], 2, EN],
    [["1.500", "12.000"], 2, PT],
    [["1 234,56", "12,00"], 2, FR],
    [["1'234.56", "12.00"], 2, CH],
    [["1,500", "250"], 0, EN],
    [["500", "250"], 2, NONE],
  ] as [string[], number, SeparatorStyle][])("%j (exp %s)", (values, exp, style) => {
    expect(inferSeparators(values, exp)).toEqual(style);
  });

  it("round-trips the formatter", () => {
    expect(formatAmount(123456, 2, PT, "parens")).toBe("(1.234,56)");
    expect(formatAmount(5, 2, EN)).toBe("0.05");
    expect(formatAmount(1500, 0, EN, "dr")).toBe("1,500 DR");
    expect(() => formatAmount(-1, 2, EN)).toThrow(RangeError);
  });
});
