import { encodeWindows1252, isCp1252Representable } from "./cp1252";

export type TextEncoding = "utf-8" | "utf-8-bom" | "utf-16le" | "utf-16be" | "windows-1252" | "utf-8-repaired";

export interface DecodedText {
  text: string;
  encoding: TextEncoding;
}

/** "Ã" followed by a Latin-1 continuation character: the fingerprint of UTF-8 read as windows-1252. */
const MOJIBAKE = /Ã[\u0080-\u00bf¡-¿]|Â[\u00a0-\u00bf]/g;

/** Share of characters that look double-encoded. */
export function mojibakeRatio(text: string): number {
  if (text.length === 0) return 0;
  return (text.match(MOJIBAKE)?.length ?? 0) / text.length;
}

/** Undoes UTF-8-read-as-windows-1252 when > 0.5% of characters look double-encoded (Part 2 §5.7). */
export function repairMojibake(text: string): string | null {
  if (mojibakeRatio(text) <= 0.005 || !isCp1252Representable(text)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(encodeWindows1252(text));
  } catch (error) {
    if (error instanceof TypeError) return null;
    throw error;
  }
}

/** Decodes statement text: BOM first, then strict UTF-8, then windows-1252, then mojibake repair. */
export function decodeText(bytes: Uint8Array): DecodedText {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder("utf-8").decode(bytes.subarray(3)), encoding: "utf-8-bom" };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes.subarray(2)), encoding: "utf-16le" };
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return { text: new TextDecoder("utf-16be").decode(bytes.subarray(2)), encoding: "utf-16be" };
  let text: string;
  let encoding: TextEncoding;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    encoding = "utf-8";
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    text = new TextDecoder("windows-1252").decode(bytes);
    encoding = "windows-1252";
  }
  const repaired = repairMojibake(text);
  return repaired === null ? { text, encoding } : { text: repaired, encoding: "utf-8-repaired" };
}

/** True when the bytes look like text (few control characters once decoded). */
export function looksLikeText(text: string): boolean {
  if (text.length === 0) return false;
  let control = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    if ((c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) || c === 0xfffd) control += 1;
  }
  return control / text.length < 0.01;
}
