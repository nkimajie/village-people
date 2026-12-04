import { MoneyError, roundDiv, type RoundingMode } from "./minor";

/** An exact rate: num / den, den a power of ten for decimal strings. */
export interface Rational {
  num: bigint;
  den: bigint;
}

/** Parses a non-negative decimal string such as "1712.4500" into an exact rational. */
export function parseRate(text: string): Rational {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text.trim());
  if (m === null) throw new RangeError(`Invalid rate "${text}"`);
  const frac = m[2] ?? "";
  return { num: BigInt(`${m[1] ?? "0"}${frac}`), den: 10n ** BigInt(frac.length) };
}

export function rateToString(rate: Rational, scale = 4): string {
  const scaled = roundDiv(rate.num * 10n ** BigInt(scale), rate.den, "half-even");
  const s = scaled.toString().padStart(scale + 1, "0");
  return scale === 0 ? s : `${s.slice(0, -scale)}.${s.slice(-scale)}`;
}

/** rate = quote / base as an exact fraction of two minor-unit amounts, adjusted for exponents. */
export function impliedRate(baseMinor: number, baseExp: number, quoteMinor: number, quoteExp: number): Rational {
  if (baseMinor === 0) throw new MoneyError("division_by_zero");
  return { num: BigInt(quoteMinor) * 10n ** BigInt(baseExp), den: BigInt(baseMinor) * 10n ** BigInt(quoteExp) };
}

/** Converts minor units between currencies with an exact rate (quote units per 1 base unit). */
export function convertMinor(amount: number, fromExp: number, toExp: number, rate: Rational, mode: RoundingMode = "half-even"): number {
  if (!Number.isSafeInteger(amount)) throw new MoneyError("not_integer");
  const out = roundDiv(BigInt(amount) * rate.num * 10n ** BigInt(toExp), rate.den * 10n ** BigInt(fromExp), mode);
  if (out > BigInt(Number.MAX_SAFE_INTEGER) || out < BigInt(Number.MIN_SAFE_INTEGER)) throw new MoneyError("overflow");
  return Number(out);
}

export function compareRates(a: Rational, b: Rational): number {
  const l = a.num * b.den;
  const r = b.num * a.den;
  return l === r ? 0 : l < r ? -1 : 1;
}

/** Spread of `effective` below `reference` in basis points, clamped at 0. */
export function spreadBps(reference: Rational, effective: Rational): number {
  if (reference.num === 0n) return 0;
  const bps = roundDiv((reference.num * effective.den - effective.num * reference.den) * 10_000n, reference.num * effective.den, "half-even");
  return bps < 0n ? 0 : Number(bps);
}
