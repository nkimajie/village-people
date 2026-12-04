import * as XLSX from "xlsx";
import { presentedRows } from "./generate";
import { SPECIMEN_WATERMARK, type LayoutDef, type SpecimenLedger } from "./types";

export interface XlsxOptions {
  /** Write the first date column as Excel date serials instead of text (the date-serial variant). */
  dateSerials?: boolean;
}

const FIXED_DATE = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));

/** Excel 1900-system serial for an ISO date (with the 1900 leap-year bug offset built in). */
export function excelSerial(iso: string): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000);
}

function sheetRows(ledger: SpecimenLedger, layout: LayoutDef, opts: XlsxOptions): (string | number)[][] {
  const rows: (string | number)[][] = [[`# ${SPECIMEN_WATERMARK}`], [layout.title], [...layout.headers]];
  for (const r of presentedRows(ledger, layout.rowOrder)) {
    const cells: (string | number)[] = layout.cells(r);
    if (opts.dateSerials === true) cells[0] = excelSerial(r.date);
    rows.push(cells);
  }
  return rows;
}

function workbook(ledger: SpecimenLedger, layout: LayoutDef, opts: XlsxOptions): XLSX.WorkBook {
  const rows = sheetRows(ledger, layout, opts);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  if (opts.dateSerials === true) {
    // Date serials only count as dates when the cell carries a date number format.
    for (let r = 3; r < rows.length; r += 1) {
      const cell = ws[XLSX.utils.encode_cell({ r, c: 0 })] as XLSX.CellObject | undefined;
      if (cell !== undefined) cell.z = "dd/mm/yyyy";
    }
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Statement");
  wb.Props = { Title: SPECIMEN_WATERMARK, Author: "Village People specimen generator", CreatedDate: FIXED_DATE, ModifiedDate: FIXED_DATE };
  return wb;
}

export function renderXlsx(ledger: SpecimenLedger, layout: LayoutDef, opts: XlsxOptions = {}): Uint8Array {
  const out = XLSX.write(workbook(ledger, layout, opts), { type: "array", bookType: "xlsx", compression: true }) as ArrayBuffer;
  return new Uint8Array(out);
}

/** HTML table saved as .xls, the way some Nigerian internet banks export. */
export function renderHtmlXls(ledger: SpecimenLedger, layout: LayoutDef): Uint8Array {
  const ws = XLSX.utils.aoa_to_sheet(sheetRows(ledger, layout, {}));
  const table = XLSX.utils.sheet_to_html(ws, { header: "", footer: "" });
  const html = `<html><head><meta charset="utf-8"><title>${layout.title}</title></head><body>${table}</body></html>`;
  return new TextEncoder().encode(html);
}
