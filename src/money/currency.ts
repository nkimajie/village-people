/** Exponent overrides: ICU data differs between engines, so the common currencies are fixed here. */
const EXPONENT_OVERRIDES: Readonly<Record<string, number>> = { NGN: 2, EUR: 2, GBP: 2, USD: 2, JPY: 0, XOF: 0, KWD: 3 };

/** Currencies the FX route accepts. */
export const SUPPORTED_FX = ["NGN", "EUR", "GBP", "USD", "CAD", "CHF", "ZAR", "GHS", "KES", "XOF", "AED"] as const;
export type SupportedFx = (typeof SUPPORTED_FX)[number];

export function isCurrencyCode(code: string): boolean {
  if (!/^[A-Z]{3}$/.test(code)) return false;
  try {
    new Intl.NumberFormat("en", { style: "currency", currency: code });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

/** Number of minor-unit digits (NGN 2, JPY 0, KWD 3). */
export function minorExponent(code: string): number {
  const fixed = EXPONENT_OVERRIDES[code];
  if (fixed !== undefined) return fixed;
  if (!isCurrencyCode(code)) throw new RangeError(`Unknown currency ${code}`);
  return new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function isSupportedFx(code: string): code is SupportedFx {
  return (SUPPORTED_FX as readonly string[]).includes(code);
}
