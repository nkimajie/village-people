import { addDays } from "@/dates/window";
import { layoutById } from "./layouts";
import { chance, int, mulberry32, pick, type Rng } from "./prng";
import { SPECIMEN_HOLDERS, type SpecimenLedger, type TruthRow } from "./types";

export interface GenerateOptions {
  /** Calendar months of activity, starting at `startMonth`. Default 2. */
  months?: number;
  /** Target number of rows; overrides the per-month default of about 24. */
  rows?: number;
  /** "YYYY-MM", default "2026-01". */
  startMonth?: string;
}

interface Template {
  narration: string;
  direction: "in" | "out";
  min: number;
  max: number;
  /** Fixed day of month for recurring items, else random. */
  day?: number;
  lateNight?: boolean;
}

/** Synthetic narrations per currency. Merchant names are public brands; people are fictional "SPECIMEN" holders. */
const MONTHLY: Record<string, Template[]> = {
  NGN: [
    { narration: "SALARY CREDIT LANTERN SPECIMEN LTD", direction: "in", min: 45_000_000, max: 45_000_000, day: 25 },
    { narration: "NETFLIX.COM SUBSCRIPTION", direction: "out", min: 440_000, max: 440_000, day: 3 },
    { narration: "DSTV SUBSCRIPTION", direction: "out", min: 1_520_000, max: 1_520_000, day: 7 },
    { narration: "SMS ALERT CHARGES", direction: "out", min: 40_000, max: 40_000, day: 28 },
    { narration: "ACCOUNT MAINTENANCE FEE", direction: "out", min: 10_000, max: 10_000, day: 28 },
  ],
  EUR: [
    { narration: "SALARY HOSPITAL SPECIMEN LISBOA", direction: "in", min: 210_000, max: 210_000, day: 24 },
    { narration: "Netflix", direction: "out", min: 1_199, max: 1_199, day: 5 },
    { narration: "Spotify", direction: "out", min: 799, max: 799, day: 12 },
    { narration: "Transfer to MAMA SPECIMEN", direction: "out", min: 20_000, max: 20_000, day: 26 },
    { narration: "Rent Moonlight Flat", direction: "out", min: 65_000, max: 65_000, day: 1 },
  ],
  GBP: [
    { narration: "SALARY SPECIMEN NHS TRUST", direction: "in", min: 240_000, max: 240_000, day: 27 },
    { narration: "Netflix", direction: "out", min: 1_099, max: 1_099, day: 9 },
    { narration: "Transfer to MAMA SPECIMEN", direction: "out", min: 15_000, max: 15_000, day: 28 },
  ],
};

const DAILY: Record<string, Template[]> = {
  NGN: [
    { narration: "POS PURCHASE CHOWDECK LAGOS", direction: "out", min: 450_000, max: 1_800_000, lateNight: true },
    { narration: "AIRTIME MTN VTU", direction: "out", min: 20_000, max: 100_000 },
    { narration: "DATA BUNDLE AIRTEL", direction: "out", min: 50_000, max: 150_000 },
    { narration: "NIP TRF TO OBI SPECIMEN", direction: "out", min: 1_000_000, max: 5_000_000 },
    { narration: "STAMP DUTY", direction: "out", min: 5_000, max: 5_000 },
    { narration: "NIP TRANSFER FEE", direction: "out", min: 2_688, max: 5_375 },
    { narration: "ATM WDL SPECIMEN BRANCH", direction: "out", min: 1_000_000, max: 4_000_000 },
    { narration: "POS CASHOUT FEE", direction: "out", min: 10_000, max: 20_000 },
    { narration: "BET9JA DEPOSIT", direction: "out", min: 200_000, max: 1_000_000, lateNight: true },
    { narration: "NIP TRF FROM ADA SPECIMEN", direction: "in", min: 2_000_000, max: 10_000_000 },
    { narration: "WEB PURCHASE JUMIA", direction: "out", min: 800_000, max: 3_500_000, lateNight: true },
  ],
  EUR: [
    { narration: "Glovo", direction: "out", min: 1_250, max: 3_400, lateNight: true },
    { narration: "Uber Eats", direction: "out", min: 1_500, max: 3_000, lateNight: true },
    { narration: "Continente", direction: "out", min: 1_800, max: 8_500 },
    { narration: "Uber", direction: "out", min: 600, max: 2_200 },
    { narration: "Pingo Doce", direction: "out", min: 900, max: 4_500 },
    { narration: "Amazon", direction: "out", min: 1_500, max: 6_000, lateNight: true },
    { narration: "MEO Carregamento", direction: "out", min: 500, max: 1_500 },
    { narration: "Levantamento Multibanco", direction: "out", min: 2_000, max: 6_000 },
    { narration: "Top-up from SPECIMEN HOLDER", direction: "in", min: 5_000, max: 20_000 },
  ],
  GBP: [
    { narration: "Deliveroo", direction: "out", min: 1_400, max: 3_200, lateNight: true },
    { narration: "Tesco", direction: "out", min: 1_200, max: 7_000 },
    { narration: "TfL Travel", direction: "out", min: 280, max: 1_100 },
    { narration: "Just Eat", direction: "out", min: 1_500, max: 2_800, lateNight: true },
    { narration: "Cash withdrawal", direction: "out", min: 2_000, max: 5_000 },
  ],
};

const pad = (n: number): string => String(n).padStart(2, "0");

function randomTime(rng: Rng, lateNight: boolean): string {
  const hour = lateNight && chance(rng, 0.4) ? pick(rng, [23, 0, 1, 2, 3]) : int(rng, 7, 21);
  return `${pad(hour)}:${pad(int(rng, 0, 59))}:${pad(int(rng, 0, 59))}`;
}

function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function nextMonth(month: string): string {
  return addDays(`${month}-${pad(daysInMonth(month))}`, 1).slice(0, 7);
}

interface Draft {
  date: string;
  time: string;
  narration: string;
  direction: "in" | "out";
  amountMinor: number;
  currency: string;
  state: TruthRow["state"];
  legGroup: string | null;
  feeMinor: number;
}

/** Builds a deterministic ground-truth ledger for one layout. */
export function generate(seed: number, layoutId: string, opts: GenerateOptions = {}): SpecimenLedger {
  const layout = layoutById(layoutId);
  const rng = mulberry32(seed);
  const currency = layout.currency;
  const months = Math.max(1, opts.months ?? 2);
  const target = opts.rows ?? months * 24;
  const daily = DAILY[currency] ?? DAILY["EUR"] ?? [];
  const monthly = MONTHLY[currency] ?? MONTHLY["EUR"] ?? [];

  const drafts: Draft[] = [];
  let month = opts.startMonth ?? "2026-01";
  const monthList: string[] = [];
  for (let i = 0; i < months; i += 1) {
    monthList.push(month);
    month = nextMonth(month);
  }
  for (const m of monthList) {
    for (const t of monthly) {
      const day = Math.min(t.day ?? int(rng, 1, 28), daysInMonth(m));
      drafts.push({ date: `${m}-${pad(day)}`, time: randomTime(rng, false), narration: t.narration, direction: t.direction, amountMinor: int(rng, t.min, t.max), currency, state: "COMPLETED", legGroup: null, feeMinor: 0 });
    }
  }
  while (drafts.length < target) {
    const m = pick(rng, monthList);
    const t = pick(rng, daily);
    const date = `${m}-${pad(int(rng, 1, daysInMonth(m)))}`;
    drafts.push({ date, time: randomTime(rng, t.lateNight === true), narration: t.narration, direction: t.direction, amountMinor: int(rng, t.min, t.max), currency, state: "COMPLETED", legGroup: null, feeMinor: 0 });
  }
  if (layout.bankId === "revolut") {
    for (const [i, m] of monthList.entries()) {
      const date = `${m}-15`;
      const group = `fx-${String(i + 1)}`;
      drafts.push({ date, time: "10:00:00", narration: "Exchanged to GBP", direction: "out", amountMinor: 10_000, currency: "EUR", state: "COMPLETED", legGroup: group, feeMinor: 0 });
      drafts.push({ date, time: "10:00:01", narration: "Exchanged from EUR", direction: "in", amountMinor: 8_600, currency: "GBP", state: "COMPLETED", legGroup: group, feeMinor: 0 });
      drafts.push({ date: `${m}-20`, time: "21:15:00", narration: "Amazon", direction: "out", amountMinor: 2_499, currency: "EUR", state: "PENDING", legGroup: null, feeMinor: 0 });
    }
  }
  if (layout.bankId === "wise") {
    for (const d of drafts) if (d.narration.startsWith("Transfer to MAMA")) d.feeMinor = 412;
  }

  drafts.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.narration.localeCompare(b.narration));

  const opening = currency === "NGN" ? 25_000_000 : 150_000;
  const balances = new Map<string, number>([[currency, opening]]);
  const rows: TruthRow[] = drafts.map((d, i) => {
    const prev = balances.get(d.currency) ?? 0;
    const delta = d.state === "COMPLETED" ? (d.direction === "in" ? d.amountMinor : -d.amountMinor) - d.feeMinor : 0;
    const next = prev + delta;
    balances.set(d.currency, next);
    return {
      date: d.date,
      time: layout.hasTime ? d.time : null,
      narration: d.narration,
      reference: `REF${String(seed % 1000).padStart(3, "0")}${String(i).padStart(5, "0")}`,
      direction: d.direction,
      amountMinor: d.amountMinor,
      currency: d.currency,
      balanceMinor: next,
      state: d.state,
      legGroup: d.legGroup,
      feeMinor: d.feeMinor,
    };
  });

  const last4 = String(int(rng, 1, 99)).padStart(4, "0");
  return {
    layoutId,
    bankDisplayName: layout.displayName,
    account: { holder: pick(rng, SPECIMEN_HOLDERS), masked: `••${last4}`, number: `000000${last4}` },
    currency,
    openingMinor: opening,
    rows,
  };
}

/** Rows in the order the file shows them (some layouts are newest-first). */
export function presentedRows(ledger: SpecimenLedger, order: "asc" | "desc"): TruthRow[] {
  return order === "asc" ? [...ledger.rows] : [...ledger.rows].reverse();
}
