/** windows-1252 bytes 0x80–0x9F that differ from Latin-1. */
const CP1252_EXTRA: Readonly<Record<string, number>> = {
  "€": 0x80,
  "‚": 0x82,
  "ƒ": 0x83,
  "„": 0x84,
  "…": 0x85,
  "†": 0x86,
  "‡": 0x87,
  "ˆ": 0x88,
  "‰": 0x89,
  "Š": 0x8a,
  "‹": 0x8b,
  "Œ": 0x8c,
  "Ž": 0x8e,
  "‘": 0x91,
  "’": 0x92,
  "“": 0x93,
  "”": 0x94,
  "•": 0x95,
  "–": 0x96,
  "—": 0x97,
  "˜": 0x98,
  "™": 0x99,
  "š": 0x9a,
  "›": 0x9b,
  "œ": 0x9c,
  "ž": 0x9e,
  "Ÿ": 0x9f,
};

/** True when every character has a windows-1252 byte. */
export function isCp1252Representable(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (!(code < 0x80 || (code >= 0xa0 && code <= 0xff) || CP1252_EXTRA[ch] !== undefined)) return false;
  }
  return true;
}

/** Encodes text as windows-1252. Unrepresentable characters become "?" (₦ becomes "N"). */
export function encodeWindows1252(text: string): Uint8Array {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0x3f;
    const extra = CP1252_EXTRA[ch];
    if (extra !== undefined) out.push(extra);
    else if (code < 0x80 || (code >= 0xa0 && code <= 0xff)) out.push(code);
    else if (ch === "₦") out.push(0x4e);
    else out.push(0x3f);
  }
  return Uint8Array.from(out);
}
