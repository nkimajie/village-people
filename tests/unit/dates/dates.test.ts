import { describe, expect, it } from "vitest";
import { inferOrder, priorOrder } from "@/dates/inferOrder";
import { monthFromName } from "@/dates/months";
import { expandYear, formatDateAs, isValidYmd, normaliseMidnightPadding, parseDate, splitTime } from "@/dates/parseDate";
import { isValidTz, statementTimezone } from "@/dates/tz";
import {
  addDays,
  analysisWindow,
  calendarMonth,
  daysBetween,
  hourOf,
  isShortWindow,
  monthlyFromWindow,
  monthsInWindow,
} from "@/dates/window";

describe("parseDate shapes", () => {
  it.each([
    ["01/03/2026", "DMY", "2026-03-01"],
    ["1/3/26", "DMY", "2026-03-01"],
    ["01-03-2026", "DMY", "2026-03-01"],
    ["01.03.2026", "DMY", "2026-03-01"],
    ["2026-03-01", "DMY", "2026-03-01"],
    ["2026/03/01", "MDY", "2026-03-01"],
    ["03/01/2026", "MDY", "2026-03-01"],
    ["01-Mar-2026", "DMY", "2026-03-01"],
    ["01 Mar 2026", "DMY", "2026-03-01"],
    ["Mar 01, 2026", "DMY", "2026-03-01"],
    ["March 1, 2026", "DMY", "2026-03-01"],
    ["01-Mar-26", "DMY", "2026-03-01"],
    ["20260301", "DMY", "2026-03-01"],
    ["03-Out-2026", "DMY", "2026-10-03"],
    ["12 set 2026", "DMY", "2026-09-12"],
    ["12 de setembro de 2026", "DMY", "2026-09-12"],
    ["15-Fev.-2026", "DMY", "2026-02-15"],
    ["5 março 2026", "DMY", "2026-03-05"],
    ["01-MAR-1999", "DMY", "1999-03-01"],
    ["2026/Mar/01", "DMY", "2026-03-01"],
    ["Mar/01/2026", "DMY", "2026-03-01"],
    ["2026-03-01T10:00:00+01:00", "DMY", "2026-03-01"],
    ["31/12/69", "DMY", "2069-12-31"],
    ["31/12/70", "DMY", "1970-12-31"],
  ] as const)("%s (%s) → %s", (raw, order, iso) => {
    expect(parseDate(raw, order)?.date).toBe(iso);
  });

  it.each([
    ["01/03/2026 14:05", "14:05", "minute"],
    ["01/03/2026 14:05:09", "14:05:09", "second"],
    ["2026-03-01T23:59:00", "23:59:00", "second"],
    ["2026-03-01T23:59:00Z", "23:59:00", "second"],
    ["01/03/2026 11:30 PM", "23:30", "minute"],
    ["01/03/2026 12:15 am", "00:15", "minute"],
    ["01-Mar-2026, 9:07 AM", "09:07", "minute"],
  ] as const)("reads the time in %s", (raw, time, precision) => {
    const r = parseDate(raw, "DMY");
    expect(r?.time).toBe(time);
    expect(r?.precision).toBe(precision);
  });

  it.each(["", "31/02/2026", "32/01/2026", "01/13/2026", "hello", "2026-13-01", "01/03/2026 25:00", "01/03/2026 13:00 PM", "01-Foo-2026", "2101-01-01"])(
    "rejects %j",
    (raw) => {
      expect(parseDate(raw, "DMY")).toBeNull();
    },
  );

  it("handles leap years", () => {
    expect(isValidYmd(2028, 2, 29)).toBe(true);
    expect(isValidYmd(2026, 2, 29)).toBe(false);
    expect(isValidYmd(2000, 2, 29)).toBe(true);
    expect(isValidYmd(1900, 2, 29)).toBe(false);
  });

  it("expands two-digit years at 70", () => {
    expect(expandYear(69, 2)).toBe(2069);
    expect(expandYear(70, 2)).toBe(1970);
    expect(expandYear(2026, 4)).toBe(2026);
  });

  it("knows month names in both languages", () => {
    expect(monthFromName("Dez")).toBe(12);
    expect(monthFromName("MARÇO")).toBe(3);
    expect(monthFromName("sept.")).toBe(9);
    expect(monthFromName("xyz")).toBeNull();
  });

  it("splits times off and rejects junk", () => {
    expect(splitTime("01/03/2026")?.time).toBeNull();
    expect(splitTime("01/03/2026 99:99")).toBeNull();
  });

  it("treats all-midnight columns as dates only", () => {
    const rows = [parseDate("01/03/2026 00:00:00", "DMY"), parseDate("02/03/2026 00:00:00", "DMY")].filter((r) => r !== null);
    expect(normaliseMidnightPadding(rows).every((r) => r.time === null && r.precision === "date")).toBe(true);
    const mixed = [...rows, parseDate("03/03/2026 10:00:00", "DMY")].filter((r) => r !== null);
    expect(normaliseMidnightPadding(mixed)[0]?.time).toBe("00:00:00");
  });

  it("formats dates the way banks print them", () => {
    expect(formatDateAs("2026-10-03", "DMY", "-", "pt-short")).toBe("03-Out-2026");
    expect(formatDateAs("2026-10-03", "MDY", "/", "numeric")).toBe("10/03/2026");
    expect(formatDateAs("2026-10-03", "YMD", ".", "en-short")).toBe("2026.Oct.03");
  });
});

describe("inferOrder", () => {
  it("decides from a day above 12", () => {
    expect(inferOrder(["01/03/2026", "15/03/2026"], "NG")).toEqual({ order: "DMY", assumed: false });
    expect(inferOrder(["03/01/2026", "03/15/2026"], "NG")).toEqual({ order: "MDY", assumed: false });
  });

  it("decides YMD from a four-digit first part", () => {
    expect(inferOrder(["2026-03-01", "2026-03-02"], "US")).toEqual({ order: "YMD", assumed: false });
  });

  it("uses inversions when every part is ≤ 12", () => {
    // As DMY this runs 1 Mar → 1 Apr → 1 May (sorted); as MDY it jumps Jan 3 → Jan 4 → Jan 5 too, so add a breaker.
    const values = ["01/03/2026", "02/03/2026", "01/04/2026", "02/04/2026"];
    expect(inferOrder(values, "US")).toEqual({ order: "DMY", assumed: false });
  });

  it("falls back to the country prior and flags it", () => {
    expect(inferOrder(["05/06/2026"], "NG")).toEqual({ order: "DMY", assumed: true });
    expect(inferOrder(["05/06/2026"], "US")).toEqual({ order: "MDY", assumed: true });
    expect(priorOrder(null)).toBe("DMY");
  });

  it("ignores columns with month names", () => {
    expect(inferOrder(["01-Mar-2026"], "US")).toEqual({ order: "MDY", assumed: false });
  });
});

describe("timezones", () => {
  it("uses the bank country, the profile for wallets, else UTC", () => {
    expect(statementTimezone("gtbank", "Europe/Lisbon")).toBe("Africa/Lagos");
    expect(statementTimezone("cgd", null)).toBe("Europe/Lisbon");
    expect(statementTimezone("revolut", "Europe/Lisbon")).toBe("Europe/Lisbon");
    expect(statementTimezone("revolut", null)).toBe("UTC");
    expect(statementTimezone("unknown", "Not/AZone")).toBe("UTC");
    expect(isValidTz("Africa/Lagos")).toBe(true);
    expect(isValidTz("Mars/Olympus")).toBe(false);
  });
});

describe("window", () => {
  it("computes the analysis window inclusively", () => {
    expect(analysisWindow(["2026-03-10", "2026-03-01", "2026-03-31"])).toEqual({ from: "2026-03-01", to: "2026-03-31", days: 31 });
    expect(analysisWindow([])).toBeNull();
    expect(daysBetween("2026-02-27", "2026-03-01")).toBe(2);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("normalises totals to an average month with one rounding", () => {
    // 3000 × 30.4375 / 30 = 3043.75 → 3044
    expect(monthlyFromWindow(3000, 30)).toBe(3044);
    expect(monthlyFromWindow(10_000, 61)).toBe(4990);
    expect(() => monthlyFromWindow(1, 0)).toThrow(RangeError);
  });

  it("flags short windows", () => {
    expect(isShortWindow({ from: "2026-03-01", to: "2026-03-10", days: 10 })).toBe(true);
    expect(isShortWindow({ from: "2026-03-01", to: "2026-03-31", days: 31 })).toBe(false);
  });

  it("lists calendar months across a year boundary", () => {
    expect(monthsInWindow({ from: "2026-11-20", to: "2027-02-03", days: 76 })).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
    expect(calendarMonth("2026-03-09")).toBe("2026-03");
    expect(hourOf("23:15")).toBe(23);
  });
});
