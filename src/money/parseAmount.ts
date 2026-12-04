/** Locale-agnostic amount parsing by string arithmetic (BUILD.md Part 2 §5.11.2). Never parseFloat. */

export type Drcr = "DR" | "CR";

export interface ParsedAmount {
  /** Non-negative minor units. */
  minor: number;
  negative: boolean;
  drcr: Drcr | null;
  /** Thousands grouping was irregular, or extra fractional digits were rounded. */
  repaired: boolean;
}

export interface SeparatorStyle {
  decimal: "." | ",";
  thousands: "," | "." | " " | "'" | "";
}

const CURRENCY_TOKENS = /(US\$|R\$|NGN|EUR|GBP|USD|CHF|Kz|₦|€|£|\$)/gi;
const DR_RE = /^(DR|Dr|dr|D|Db|DB|Deb|DEB|deb)$/;
const CR_RE = /^(CR|Cr|cr|C|Cd|CD|Cred|CRED|cred)$/;

/** Normalises spaces and strips currency symbols and codes. */
export function cleanAmountText(raw: string): string {
  let s = raw.replace(/[\u00a0\u2007\u202f\u2009]/g, " ").trim();
  s = s.replace(/(^|[^A-Za-z])N(?=\s?[\d(.-])/g, "$1");
  s = s.replace(CURRENCY_TOKENS, "");
  return s.trim();
}

interface SignSplit {
  body: string;
  negative: boolean;
  drcr: Drcr | null;
}

function splitSign(input: string): SignSplit | null {
  let s = input.trim();
  let negative = false;
  let drcr: Drcr | null = null;
  const marker = /^([A-Za-z]{1,4})\.?\s*(.*)$/.exec(s) ?? null;
  const trailing = /^(.*?)\s*([A-Za-z]{1,4})\.?$/.exec(s) ?? null;
  const take = (tok: string): boolean => {
    if (DR_RE.test(tok)) drcr = "DR";
    else if (CR_RE.test(tok)) drcr = "CR";
    else return false;
    return true;
  };
  if (trailing !== null && /\d/.test(trailing[1] ?? "") && take(trailing[2] ?? "")) s = (trailing[1] ?? "").trim();
  else if (marker !== null && /\d/.test(marker[2] ?? "") && take(marker[1] ?? "")) s = (marker[2] ?? "").trim();
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1).trim();
  }
  if (/^[-−]/.test(s)) {
    negative = !negative;
    s = s.slice(1).trim();
  } else if (/^\+/.test(s)) {
    s = s.slice(1).trim();
  } else if (/[-−]$/.test(s)) {
    negative = !negative;
    s = s.slice(0, -1).trim();
  }
  if (/[^0-9.,' ]/.test(s) || !/\d/.test(s)) return null;
  return { body: s, negative, drcr };
}

/**
 * Infers decimal and thousands separators for a whole column (Part 2 §5.11.2 step 3).
 * `exponent` is the currency's minor-unit digit count.
 */
export function inferSeparators(values: readonly string[], exponent: number): SeparatorStyle {
  const bodies = values
    .map((v) => splitSign(cleanAmountText(v))?.body ?? "")
    .filter((b) => b !== "")
    .map((b) => b.replace(/(\d)[ '](?=\d{3}(?!\d))/g, "$1"));
  const spaced = hasGroupingSpace(values) ? " " : hasApostrophe(values) ? "'" : "";
  const both = bodies.filter((b) => b.includes(".") && b.includes(","));
  if (both.length > 0) {
    const commaLast = both.filter((b) => b.lastIndexOf(",") > b.lastIndexOf(".")).length;
    return commaLast * 2 > both.length ? { decimal: ",", thousands: "." } : { decimal: ".", thousands: "," };
  }
  for (const sep of [",", "."] as const) {
    const withSep = bodies.filter((b) => b.includes(sep));
    if (withSep.length === 0) continue;
    const decimalLike = withSep.filter((b) => {
      const parts = b.split(sep);
      return parts.length === 2 && exponent > 0 && parts[1]?.length === exponent;
    }).length;
    const other = sep === "," ? "." : ",";
    return decimalLike >= 0.9 * withSep.length ? { decimal: sep, thousands: spaced } : { decimal: other, thousands: sep };
  }
  return { decimal: ".", thousands: spaced };
}

const hasGroupingSpace = (values: readonly string[]): boolean => values.some((v) => /\d[ \u00a0\u202f]\d{3}/.test(v));
const hasApostrophe = (values: readonly string[]): boolean => values.some((v) => /\d'\d{3}/.test(v));

/** Parses one cell with the column's separator style. Returns null when the text is not an amount. */
export function parseAmount(raw: string, style: SeparatorStyle, exponent: number): ParsedAmount | null {
  const split = splitSign(cleanAmountText(raw));
  if (split === null) return null;
  let body = split.body.replace(/(\d)[ '](?=\d{3}(?!\d))/g, "$1");
  if (/\s/.test(body)) return null;
  let repaired = false;
  const otherSep = style.decimal === "." ? "," : ".";
  if (style.thousands !== "" && style.thousands !== " " && style.thousands !== "'") {
    const groups = body.split(style.decimal)[0]?.split(style.thousands) ?? [];
    if (groups.length > 1 && groups.slice(1).some((g) => g.length !== 3)) {
      // Irregular grouping is repaired only when a decimal part makes the value unambiguous ("12,34.56").
      // Without one, "1,234,56" could be a mistyped decimal, so it is rejected.
      if (!body.includes(style.decimal)) return null;
      repaired = true;
    }
    body = body.split(style.thousands).join("");
  } else if (body.includes(otherSep)) {
    return null;
  }
  const parts = body.split(style.decimal);
  if (parts.length > 2) return null;
  const intPart = parts[0] ?? "";
  let frac = parts[1] ?? "";
  if (!/^\d*$/.test(intPart) || !/^\d*$/.test(frac) || (intPart === "" && frac === "")) return null;
  let roundUp = false;
  if (frac.length > exponent) {
    const kept = frac.slice(0, exponent);
    const dropped = frac.slice(exponent);
    const first = Number(dropped[0]);
    const restNonZero = /[1-9]/.test(dropped.slice(1));
    const lastKept = exponent === 0 ? Number(intPart.at(-1) ?? "0") : Number(kept.at(-1) ?? "0");
    roundUp = first > 5 || (first === 5 && (restNonZero || lastKept % 2 === 1));
    frac = kept;
    repaired = true;
  }
  const digits = `${intPart === "" ? "0" : intPart}${frac.padEnd(exponent, "0")}`;
  let minor = BigInt(digits);
  if (roundUp) minor += 1n;
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return { minor: Number(minor), negative: split.negative, drcr: split.drcr, repaired };
}
