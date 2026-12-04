export interface FingerprintInput {
  bankId: string;
  maskedNumber: string | null;
  currency: string;
  postedDate: string;
  direction: "in" | "out";
  amountMinor: number;
}

/**
 * Narration normalisation for fingerprints (Part 2 §5.13): upper-case, drop non-alphanumerics, drop digit runs of 6+
 * (references differ between PDF and CSV exports of the same row), keep the first 32 characters.
 */
export function normaliseForFp(narration: string): string {
  return narration
    .normalize("NFKD")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/\p{N}{6,}/gu, "")
    .slice(0, 32);
}

export function accountKey(bankId: string, maskedNumber: string | null, currency: string): string {
  return `${bankId}:${maskedNumber ?? currency}`;
}

/** The exact string that is hashed. Exposed for tests. */
export function fingerprintPreimage(input: FingerprintInput, narration: string): string {
  return [
    accountKey(input.bankId, input.maskedNumber, input.currency),
    input.postedDate,
    input.direction,
    String(input.amountMinor),
    input.currency,
    normaliseForFp(narration),
  ].join("\u001f");
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 64-char hex fingerprint. The balance is not included because some exports omit it. */
export function fingerprint(input: FingerprintInput, narration: string): Promise<string> {
  return sha256Hex(fingerprintPreimage(input, narration));
}

/** Assigns the 0-based occurrence among identical fingerprints in chronological order within one statement. */
export function assignOccurrences(fingerprints: readonly string[]): number[] {
  const seen = new Map<string, number>();
  return fingerprints.map((fp) => {
    const n = seen.get(fp) ?? 0;
    seen.set(fp, n + 1);
    return n;
  });
}
