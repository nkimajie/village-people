/** Integer-only money maths on minor units. Every result is a safe integer or a MoneyError. */

export type MoneyErrorCode = "currency_mismatch" | "overflow" | "division_by_zero" | "not_integer";

export class MoneyError extends Error {
  readonly code: MoneyErrorCode;

  constructor(code: MoneyErrorCode) {
    super(code);
    this.name = "MoneyError";
    this.code = code;
  }
}

export interface Amount {
  amountMinor: number;
  currency: string;
}

export type RoundingMode = "half-even" | "half-up" | "floor" | "ceil";

function safe(n: bigint): number {
  if (n > BigInt(Number.MAX_SAFE_INTEGER) || n < BigInt(Number.MIN_SAFE_INTEGER)) throw new MoneyError("overflow");
  return Number(n);
}

function int(n: number): bigint {
  if (!Number.isSafeInteger(n)) throw new MoneyError("not_integer");
  return BigInt(n);
}

/** Rounded integer division of two bigints. "half-up" rounds halves away from zero. */
export function roundDiv(num: bigint, den: bigint, mode: RoundingMode = "half-even"): bigint {
  if (den === 0n) throw new MoneyError("division_by_zero");
  if (den < 0n) return roundDiv(-num, -den, mode);
  let floor = num / den;
  if (num % den !== 0n && num < 0n) floor -= 1n;
  const rem = num - floor * den;
  if (rem === 0n) return floor;
  if (mode === "floor") return floor;
  if (mode === "ceil") return floor + 1n;
  const twice = rem * 2n;
  if (twice < den) return floor;
  if (twice > den) return floor + 1n;
  if (mode === "half-up") return num < 0n ? floor : floor + 1n;
  return floor % 2n === 0n ? floor : floor + 1n;
}

function sameCurrency(a: Amount, b: Amount): void {
  if (a.currency !== b.currency) throw new MoneyError("currency_mismatch");
}

export function add(a: Amount, b: Amount): Amount {
  sameCurrency(a, b);
  return { amountMinor: safe(int(a.amountMinor) + int(b.amountMinor)), currency: a.currency };
}

export function sub(a: Amount, b: Amount): Amount {
  sameCurrency(a, b);
  return { amountMinor: safe(int(a.amountMinor) - int(b.amountMinor)), currency: a.currency };
}

export function sum(list: readonly Amount[], currency: string): Amount {
  let total = 0n;
  for (const a of list) {
    if (a.currency !== currency) throw new MoneyError("currency_mismatch");
    total += int(a.amountMinor);
  }
  return { amountMinor: safe(total), currency };
}

/** Sum of plain minor-unit numbers of one currency. */
export function sumMinor(values: readonly number[]): number {
  let total = 0n;
  for (const v of values) total += int(v);
  return safe(total);
}

/** round(amount × num / den), computed exactly with BigInt. */
export function mulRatio(amount: number, num: number | bigint, den: number | bigint, mode: RoundingMode = "half-even"): number {
  const n = typeof num === "bigint" ? num : int(num);
  const d = typeof den === "bigint" ? den : int(den);
  return safe(roundDiv(int(amount) * n, d, mode));
}

export function divRound(amount: number, divisor: number, mode: RoundingMode = "half-even"): number {
  return safe(roundDiv(int(amount), int(divisor), mode));
}

/** Largest-remainder allocation: non-negative integer parts proportional to weights that sum exactly to total. */
export function allocate(total: number, weights: readonly number[]): number[] {
  if (weights.length === 0) return [];
  if (weights.some((w) => !Number.isSafeInteger(w) || w < 0)) throw new MoneyError("not_integer");
  const t = int(total);
  const ws = weights.map(BigInt);
  const wSum = ws.reduce((a, b) => a + b, 0n);
  if (wSum === 0n) {
    const parts = weights.map(() => 0n);
    parts[0] = t;
    return parts.map(safe);
  }
  const sign = t < 0n ? -1n : 1n;
  const abs = t * sign;
  const base = ws.map((w) => (abs * w) / wSum);
  const rema = ws.map((w, i) => ({ i, r: (abs * w) % wSum }));
  let left = abs - base.reduce((a, b) => a + b, 0n);
  rema.sort((x, y) => (y.r > x.r ? 1 : y.r < x.r ? -1 : x.i - y.i));
  for (const { i } of rema) {
    if (left === 0n) break;
    base[i] = (base[i] ?? 0n) + 1n;
    left -= 1n;
  }
  return base.map((b) => safe(b * sign));
}

export function isZero(a: Amount): boolean {
  return a.amountMinor === 0;
}

export function negate(a: Amount): Amount {
  return { amountMinor: safe(-int(a.amountMinor)), currency: a.currency };
}
