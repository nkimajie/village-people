import { formatDateAs } from "@/dates/parseDate";
import { formatAmount } from "@/money/format";
import type { SeparatorStyle } from "@/money/parseAmount";
import type { TruthRow } from "../types";

export const EN: SeparatorStyle = { decimal: ".", thousands: "," };
export const PT: SeparatorStyle = { decimal: ",", thousands: "." };

/** Unsigned amount, or "" when the row is on the other side. */
export const side = (row: TruthRow, dir: "in" | "out", style: SeparatorStyle = EN): string =>
  row.direction === dir ? formatAmount(row.amountMinor, 2, style) : "";

/** Signed amount: negative for money out. */
export const signed = (row: TruthRow, style: SeparatorStyle = EN): string =>
  formatAmount(row.amountMinor, 2, style, row.direction === "out" ? "leading-minus" : "plain");

export const balance = (row: TruthRow, style: SeparatorStyle = EN): string =>
  formatAmount(Math.abs(row.balanceMinor), 2, style, row.balanceMinor < 0 ? "leading-minus" : "plain");

export const dmySlash = (iso: string): string => formatDateAs(iso, "DMY", "/", "numeric");
export const dmyDash = (iso: string): string => formatDateAs(iso, "DMY", "-", "numeric");
export const dMonY = (iso: string): string => formatDateAs(iso, "DMY", "-", "en-short");
export const ymd = (iso: string): string => iso;
export const time = (row: TruthRow): string => row.time ?? "00:00:00";
export const dmySlashTime = (row: TruthRow): string => `${dmySlash(row.date)} ${time(row)}`;
export const ymdTime = (row: TruthRow): string => `${row.date} ${time(row)}`;
