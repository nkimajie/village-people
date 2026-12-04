import { int, mulberry32 } from "./prng";

/** Deflate supplied by the caller (Node zlib in scripts and tests), so this module stays isomorphic. */
export type Deflate = (data: Uint8Array) => Uint8Array;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = (CRC_TABLE[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u32(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function chunk(type: string, data: Uint8Array): number[] {
  const typeBytes = Array.from({ length: type.length }, (_, i) => type.charCodeAt(i));
  const crc = crc32(Uint8Array.from([...typeBytes, ...data]));
  return [...u32(data.length), ...typeBytes, ...data, ...u32(crc)];
}

/** Encodes an 8-bit greyscale image as PNG. */
export function encodeGreyPng(width: number, height: number, pixels: Uint8Array, deflate: Deflate): Uint8Array {
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width + 1)] = 0;
    raw.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }
  const ihdr = Uint8Array.from([...u32(width), ...u32(height), 8, 0, 0, 0, 0]);
  return Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk("IHDR", ihdr), ...chunk("IDAT", deflate(raw)), ...chunk("IEND", new Uint8Array(0))]);
}

/** A page image of grey "text-like" bars: looks like a photographed statement, carries no text layer. */
export function scannedPagePng(seed: number, deflate: Deflate, width = 420, height = 300): Uint8Array {
  const rng = mulberry32(seed);
  const px = new Uint8Array(width * height).fill(245);
  for (let row = 20; row < height - 20; row += 12) {
    let x = 16;
    while (x < width - 30) {
      const w = int(rng, 8, 40);
      for (let y = row; y < row + 6; y += 1) for (let i = x; i < Math.min(x + w, width - 16); i += 1) px[y * width + i] = 60;
      x += w + int(rng, 4, 12);
    }
  }
  return encodeGreyPng(width, height, px, deflate);
}
