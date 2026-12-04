import type { SpiritId } from "./types";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** ULID (26 chars, Crockford base32): 48-bit time + 80 random bits. Sortable by creation time. */
export function ulid(now: number = Date.now(), random: (bytes: number) => Uint8Array = randomBytes): string {
  if (!Number.isSafeInteger(now) || now < 0 || now > 2 ** 48 - 1) throw new RangeError("ulid time out of range");
  let time = "";
  let t = now;
  for (let i = 0; i < 10; i += 1) {
    time = CROCKFORD.charAt(t % 32) + time;
    t = Math.floor(t / 32);
  }
  const bytes = random(16);
  let rand = "";
  for (let i = 0; i < 16; i += 1) rand += CROCKFORD.charAt((bytes[i] ?? 0) % 32);
  return time + rand;
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  globalThis.crypto.getRandomValues(out);
  return out;
}

export function isUlid(value: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]{26}$/.test(value);
}

/** Stable spirit instance id across uploads: `${spiritId}:${kind}:${key}`. */
export function spiritInstanceId(spiritId: SpiritId, subjectKind: string, subjectKey: string): string {
  return `${spiritId}:${subjectKind}:${subjectKey}`;
}
