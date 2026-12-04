import type { Drcr, SeparatorStyle } from "./parseAmount";

export type SignStyle = "plain" | "leading-minus" | "trailing-minus" | "parens" | "dr" | "cr";

/** Formats minor units as a bank would print them. Used by the specimen generator and the parser round-trip tests. */
export function formatAmount(minor: number, exponent: number, style: SeparatorStyle, sign: SignStyle = "plain"): string {
  if (!Number.isSafeInteger(minor) || minor < 0) throw new RangeError("minor must be a non-negative safe integer");
  const digits = String(minor).padStart(exponent + 1, "0");
  const intDigits = exponent === 0 ? digits : digits.slice(0, -exponent);
  const frac = exponent === 0 ? "" : digits.slice(-exponent);
  const grouped = style.thousands === "" ? intDigits : intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, style.thousands);
  const body = frac === "" ? grouped : `${grouped}${style.decimal}${frac}`;
  switch (sign) {
    case "plain":
      return body;
    case "leading-minus":
      return `-${body}`;
    case "trailing-minus":
      return `${body}-`;
    case "parens":
      return `(${body})`;
    case "dr":
      return `${body} DR`;
    case "cr":
      return `${body} CR`;
  }
}

export function signOf(sign: SignStyle): { negative: boolean; drcr: Drcr | null } {
  return {
    negative: sign === "leading-minus" || sign === "trailing-minus" || sign === "parens",
    drcr: sign === "dr" ? "DR" : sign === "cr" ? "CR" : null,
  };
}

export { formatMoney } from "@/i18n/format";
