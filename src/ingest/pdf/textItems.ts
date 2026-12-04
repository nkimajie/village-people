import type { Item, PdfPage, PdfTextItem } from "./types";

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

function isTextItem(v: unknown): v is PdfTextItem {
  return typeof v === "object" && v !== null && "str" in v && "transform" in v;
}

/** Converts one pdf.js text item to an Item (x, y from the transform; height and angle from its matrix). */
export function toItem(raw: PdfTextItem, page: number): Item {
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = raw.transform;
  const h = Math.hypot(c, d) || raw.height;
  return { str: raw.str, x: e, y: f, w: raw.width, h, angleDeg: (Math.atan2(b, a) * 180) / Math.PI, font: raw.fontName, page };
}

/**
 * Drops items that are not table text (Part 2 §5.4.3): blank, rotated (watermarks), invisible or giant,
 * outside the crop box, or exact duplicates from fake-bold rendering.
 */
export function filterItems(items: readonly Item[], view: readonly number[]): Item[] {
  const [vx0 = 0, vy0 = 0, vx1 = Number.POSITIVE_INFINITY, vy1 = Number.POSITIVE_INFINITY] = view;
  const visible = items.filter((i) => i.str.trim() !== "" && Math.abs(i.angleDeg) <= 2);
  const mh = median(visible.map((i) => i.h));
  const kept: Item[] = [];
  for (const it of visible) {
    if (it.h < 2 || (mh > 0 && it.h > 3 * mh)) continue;
    if (it.x + it.w < vx0 || it.x > vx1 || it.y + it.h < vy0 || it.y > vy1) continue;
    if (kept.some((k) => k.str === it.str && Math.abs(k.x - it.x) < 0.5 && Math.abs(k.y - it.y) < 0.5)) continue;
    kept.push(it);
  }
  return kept;
}

/** Reads and filters one page's text items. */
export async function pageItems(page: PdfPage, pageNo: number): Promise<Item[]> {
  const content = await page.getTextContent({ includeMarkedContent: false });
  const items = content.items.filter(isTextItem).map((raw) => toItem(raw, pageNo));
  return filterItems(items, page.view);
}
