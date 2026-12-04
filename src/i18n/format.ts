import { LOCALE_INFO, type Locale } from "./locales";

/** An amount in integer minor units of its own ISO 4217 currency (the domain `Money` shape; bigint allowed for big sums). */
export interface MoneyLike {
  amountMinor: number | bigint;
  currency: string;
}

const intlLocale = (locale: Locale): string => LOCALE_INFO[locale].intl;

/** Number of minor-unit digits for a currency (2 for NGN/EUR/GBP, 0 for JPY, 3 for KWD). */
export function currencyDigits(currency: string): number {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

/** Exact decimal string for minor units, so Intl never sees a binary float. */
export function minorToDecimalString(minor: bigint, digits: number): string {
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  if (digits === 0) return `${negative ? "-" : ""}${abs.toString()}`;
  const s = abs.toString().padStart(digits + 1, "0");
  return `${negative ? "-" : ""}${s.slice(0, -digits)}.${s.slice(-digits)}`;
}

export interface MoneyFormatOptions {
  /** Drop the minor digits when they are zero (₦5,000 instead of ₦5,000.00). Default false. */
  trimZeroMinor?: boolean;
  /** Always show the sign (+/−). Default false. */
  signed?: boolean;
  /** Compact notation for large HUD numbers (₦1.2M). Default false. */
  compact?: boolean;
}

type DecimalFormat = (value: string) => string;

function formatter(locale: Locale, opts: Intl.NumberFormatOptions): DecimalFormat {
  const nf = new Intl.NumberFormat(intlLocale(locale), opts);
  // Intl.NumberFormat accepts exact decimal strings (ES2023 "Intl.NumberFormat v3").
  return (value) => nf.format(value as unknown as number);
}

export function formatMoney(money: MoneyLike, locale: Locale, options: MoneyFormatOptions = {}): string {
  if (typeof money.amountMinor === "number" && !Number.isSafeInteger(money.amountMinor)) {
    throw new RangeError("amountMinor must be a safe integer");
  }
  const minor = BigInt(money.amountMinor);
  const digits = currencyDigits(money.currency);
  const fullUnits = digits === 0 || minor % 10n ** BigInt(digits) === 0n;
  const minDigits = options.trimZeroMinor === true && fullUnits ? 0 : digits;
  const fmt = formatter(locale, {
    style: "currency",
    currency: money.currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: options.compact === true ? 0 : minDigits,
    maximumFractionDigits: options.compact === true ? 1 : digits,
    signDisplay: options.signed === true ? "exceptZero" : "auto",
    notation: options.compact === true ? "compact" : "standard",
  });
  return fmt(minorToDecimalString(minor, digits));
}

/** Formats a ratio in basis points (1 bp = 0.01%) as a percentage string. */
export function formatPercent(basisPoints: number | bigint, locale: Locale, fractionDigits = 1): string {
  const bp = BigInt(basisPoints);
  return formatter(locale, {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  })(minorToDecimalString(bp, 4));
}

export function formatNumber(value: number | bigint, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export interface DateFormatOptions {
  style?: "short" | "medium" | "long";
  timeZone?: string;
}

const DATE_STYLES: Record<NonNullable<DateFormatOptions["style"]>, Intl.DateTimeFormatOptions> = {
  short: { day: "numeric", month: "short" },
  medium: { day: "numeric", month: "short", year: "numeric" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
};

/** Formats a calendar date. Plain `YYYY-MM-DD` strings are treated as dates without a time zone. */
export function formatDate(value: Date | string, locale: Locale, options: DateFormatOptions = {}): string {
  const plainDate = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = typeof value === "string" ? new Date(plainDate ? `${value}T12:00:00Z` : value) : value;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    ...DATE_STYLES[options.style ?? "medium"],
    timeZone: plainDate ? "UTC" : options.timeZone,
  }).format(date);
}

/** Formats a time of day ("23:15" in pt-PT, "11:15 pm" in en-NG). */
export function formatTime(value: Date, locale: Locale, timeZone?: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { hour: "numeric", minute: "2-digit", timeZone }).format(value);
}

/** Formats an hour of day (0–23) as a short clock label without minutes in the active locale. */
export function formatHour(hour: number, locale: Locale): string {
  const d = new Date(Date.UTC(2026, 0, 1, hour, 0, 0));
  return new Intl.DateTimeFormat(intlLocale(locale), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(d);
}

/** Formats a `YYYY-MM` month, e.g. "March 2026" or "março de 2026". */
export function formatMonth(month: string, locale: Locale): string {
  const [y, m] = month.split("-").map(Number);
  if (y === undefined || m === undefined || Number.isNaN(y) || Number.isNaN(m)) throw new RangeError(`Invalid month "${month}"`);
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 15)),
  );
}

/** Relative month label ("last month", "this month", "in 2 months"). `offset` is months from now. */
export function formatRelativeMonth(offset: number, locale: Locale): string {
  return new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" }).format(offset, "month");
}
