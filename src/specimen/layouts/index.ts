import type { LayoutDef } from "../types";
import { dmySlash, side, balance } from "./cells";
import { EUROPEAN_LAYOUTS } from "./europe";
import { NIGERIAN_LAYOUTS } from "./nigeria";

/** The fictional specimen bank used in fixtures and the demo (verified by construction). */
export const LANTERN_MFB: LayoutDef = {
  id: "lantern-mfb",
  bankId: "lantern-mfb",
  displayName: "Lantern Microfinance Bank",
  currency: "NGN",
  formats: ["pdf", "xlsx", "csv"],
  headers: ["Date", "Value Date", "Narration", "Reference", "Debit", "Credit", "Balance"],
  delimiter: ",",
  amountStyle: { decimal: ".", thousands: "," },
  rowOrder: "asc",
  hasTime: false,
  title: "Lantern Microfinance Bank — Statement of Account",
  cells: (r) => [dmySlash(r.date), dmySlash(r.date), r.narration, r.reference, side(r, "out"), side(r, "in"), balance(r)],
};

export const LAYOUTS: readonly LayoutDef[] = [...NIGERIAN_LAYOUTS, ...EUROPEAN_LAYOUTS, LANTERN_MFB];

export function layoutById(id: string): LayoutDef {
  const layout = LAYOUTS.find((l) => l.id === id);
  if (layout === undefined) throw new RangeError(`Unknown specimen layout "${id}"`);
  return layout;
}
