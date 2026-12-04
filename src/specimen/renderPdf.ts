import fontkit from "@pdf-lib/fontkit";
import { degrees, PDFDocument, rgb, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";
import { presentedRows } from "./generate";
import { SPECIMEN_FOOTER, SPECIMEN_WATERMARK, type LayoutDef, type SpecimenLedger, type TruthRow } from "./types";

export interface PdfOptions {
  /** Embedded TTF bytes (vendor/fonts/NotoSans-Regular.ttf) so ₦ and Portuguese accents render. */
  fontBytes: Uint8Array;
  /** Rows per page; default 26. */
  rowsPerPage?: number;
  /** Reverse the layout's row order (the `lantern-mfb-desc.pdf` variant). */
  rowOrder?: "asc" | "desc";
  /** Password-protect the PDF (user password). */
  userPassword?: string;
}

const FIXED_DATE = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));
const PAGE = { width: 842, height: 595 };
const MARGIN = 32;
const FONT_SIZE = 7;
const LINE = 11;

function fitText(font: PDFFont, text: string, width: number): string[] {
  if (font.widthOfTextAtSize(text, FONT_SIZE) <= width) return [text];
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur === "" ? w : `${cur} ${w}`;
    if (font.widthOfTextAtSize(next, FONT_SIZE) > width && cur !== "") {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur !== "") lines.push(cur);
  return lines.slice(0, 2);
}

function drawChrome(page: PDFPage, font: PDFFont, layout: LayoutDef, ledger: SpecimenLedger, pageNo: number, pages: number): void {
  page.drawText(layout.title, { x: MARGIN, y: PAGE.height - MARGIN, size: 11, font });
  page.drawText(`${ledger.account.holder}  ·  Account ${ledger.account.number}  ·  ${ledger.currency}`, {
    x: MARGIN,
    y: PAGE.height - MARGIN - 14,
    size: 8,
    font,
  });
  page.drawText(SPECIMEN_FOOTER, { x: MARGIN, y: MARGIN - 12, size: 7, font, color: rgb(0.4, 0.4, 0.4) });
  page.drawText(`Page ${String(pageNo)} of ${String(pages)}`, { x: PAGE.width - MARGIN - 60, y: MARGIN - 12, size: 7, font });
  page.drawText(SPECIMEN_WATERMARK, {
    x: 220,
    y: 90,
    size: 34,
    font,
    rotate: degrees(45),
    color: rgb(0.85, 0.85, 0.85),
    opacity: 0.5,
  });
}

/** Multi-page text-layer PDF with per-page header and footer, wrapped narrations and a rotated watermark. */
export async function renderPdf(ledger: SpecimenLedger, layout: LayoutDef, opts: PdfOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(opts.fontBytes, { subset: false });
  doc.setTitle(SPECIMEN_WATERMARK);
  doc.setProducer("Village People specimen generator");
  doc.setCreator("Village People specimen generator");
  doc.setCreationDate(FIXED_DATE);
  doc.setModificationDate(FIXED_DATE);

  const rows: TruthRow[] = presentedRows(ledger, opts.rowOrder ?? layout.rowOrder);
  const perPage = opts.rowsPerPage ?? 26;
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const colWidth = (PAGE.width - MARGIN * 2) / layout.headers.length;
  for (let p = 0; p < pages; p += 1) {
    const page = doc.addPage([PAGE.width, PAGE.height]);
    drawChrome(page, font, layout, ledger, p + 1, pages);
    let y = PAGE.height - MARGIN - 40;
    layout.headers.forEach((h, i) => {
      page.drawText(h, { x: MARGIN + i * colWidth, y, size: FONT_SIZE, font });
    });
    y -= LINE + 4;
    for (const row of rows.slice(p * perPage, (p + 1) * perPage)) {
      const cells = layout.cells(row);
      let rowLines = 1;
      cells.forEach((cell, i) => {
        const lines = fitText(font, cell, colWidth - 4);
        rowLines = Math.max(rowLines, lines.length);
        lines.forEach((line, j) => {
          page.drawText(line, { x: MARGIN + i * colWidth, y: y - j * LINE, size: FONT_SIZE, font });
        });
      });
      y -= LINE * rowLines + 3;
    }
  }
  if (opts.userPassword !== undefined) {
    doc.encrypt({ userPassword: opts.userPassword, ownerPassword: `${opts.userPassword}-owner` });
  }
  return doc.save({ useObjectStreams: false });
}

/** A scanned-looking PDF: every page is an image of blocky "text" bars, with no text layer at all. */
export async function renderScannedPdf(pageImages: readonly Uint8Array[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.setProducer("Village People specimen generator");
  doc.setCreationDate(FIXED_DATE);
  doc.setModificationDate(FIXED_DATE);
  for (const png of pageImages) {
    const image = await doc.embedPng(png);
    const page = doc.addPage([PAGE.width, PAGE.height]);
    page.drawImage(image, { x: 0, y: 0, width: PAGE.width, height: PAGE.height });
  }
  return doc.save({ useObjectStreams: false });
}
