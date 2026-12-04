import { z } from "zod";
import {
  CurrencyCode,
  MinorUnits,
  Money,
  IsoDate,
  LocalTime,
  IanaTz,
  SourceKind,
  SpiritId,
  TriageState,
  Locale,
  Tone,
  ColumnRole,
} from "./schemas";

// Persisted schemas, part 2: spirits, actions, Family Duty, goals, profile, chat, settings, recipes, FX cache and tales (BUILD.md Part 2 §4.6–§4.13).

export const SpiritSubject = z.object({            // what exactly the spirit is about
  kind: z.enum(["merchant", "fee-type", "corridor", "time-window", "category", "pair", "alert-set"]),
  key: z.string(),                                  // "netflix", "sms-alert", "EUR>NGN", "23-04", "cash" …
  labelKey: z.string().nullable(),                  // message key, or null → display key as-is (merchant name)
}).strict();

export const SpiritInstance = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),                                   // `${spiritId}:${subject.kind}:${subject.key}`  (stable across uploads)
  spiritId: SpiritId,
  subject: SpiritSubject,
  computedAt: z.iso.datetime(),
  window: z.object({ from: IsoDate, to: IsoDate, days: z.number().int().positive() }).strict(),
  currency: CurrencyCode,                           // display currency of this instance (the transactions' currency)
  monthlyCostMinor: MinorUnits,                     // ≥ 0 — drives size
  yearlyCostMinor: MinorUnits,                      // monthly × 12
  totalInWindowMinor: MinorUnits,
  monthlyCostHomeMinor: MinorUnits,                 // converted to profile.homeCurrency with reference FX
  evidenceTxIds: z.array(z.string()),               // every transaction that supports the detection
  attributedTxIds: z.array(z.string()),             // exclusive set used for totals (§6.3)
  evidenceAlertIds: z.array(z.string()),
  slots: z.record(z.string(), z.object({ kind: z.enum(["money", "count", "percent", "date", "text"]), value: z.string() }).strict()),
  confidence: z.number().min(0).max(1),             // < 0.8 → "uncertain" visual
  isNew: z.boolean(),                               // not present in the previous batch's instances
  details: z.record(z.string(), z.unknown()),       // detector-specific, typed per detector in detectors/*.ts
  reasonKeys: z.array(z.string()),                  // message keys for "Why we think so"
}).strict();

export const Triage = z.object({
  schemaVersion: z.literal(1),
  instanceId: z.string(),                           // SpiritInstance.id
  state: TriageState,
  updatedAt: z.iso.datetime(),
}).strict();

export const BanishKind = z.enum([
  "cancel-guide", "dispute-letter", "curfew", "cap", "reminder", "corridor-hint",
  "bundle-hint", "repayment-plan", "cash-envelope", "deposit-cap", "alert-switch", "verify-checklist",
  "batch-transfers", "intra-bank-hint", "cash-log",
]);
// Part 1's camelCase UI action ids map onto these kinds (table in Part 4 §0). "Keep as friend" is the Keep triage,
// and "Talk to someone" is the helpline support link; neither is a BanishKind and neither creates a pledge.

export const BanishAction = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  instanceId: z.string(),
  spiritId: SpiritId,
  kind: BanishKind,
  params: z.record(z.string(), z.unknown()),        // validated per kind by src/actions/*.ts schemas
  confirmedByUserAt: z.iso.datetime(),         // every action requires a tap; never created without it
  origin: z.enum(["spirit-sheet", "maigadi-chat", "watch-report", "drag-to-fire"]),
  artefact: z.object({                              // what the action produced
    kind: z.enum(["ics", "letter", "guide", "none"]),
    filename: z.string().nullable(),
  }).strict(),
}).strict();

export const Pledge = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  instanceId: z.string(),
  spiritId: SpiritId,
  actionId: z.string(),
  pledgedAt: z.iso.datetime(),
  baselineMonthlyMinor: MinorUnits,                 // the instance's monthlyCost at pledge time
  currency: CurrencyCode,
  baselineMonthlyHomeMinor: MinorUnits,
  status: z.enum(["pledged", "confirmed", "partially-confirmed", "relapsed"]),
}).strict();

export const Confirmation = z.object({             // append-only
  schemaVersion: z.literal(1),
  id: z.string(),
  pledgeId: z.string(),
  batchId: z.string(),                              // the upload that proved it
  checkedWindow: z.object({ from: IsoDate, to: IsoDate }).strict(),
  observedMonthlyMinor: MinorUnits,
  rescuedMonthlyMinor: MinorUnits,                  // max(0, baseline − observed)
  rescuedMonthlyHomeMinor: MinorUnits,
  createdAt: z.iso.datetime(),
}).strict();

export const FamilyDutyPair = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  outTxId: z.string(),                              // EUR/GBP/USD… outflow
  inTxId: z.string().nullable(),                    // NGN inflow; null when manual
  manualReceivedMinor: MinorUnits.nullable(),       // "How much did Mama receive?"
  receivedCurrency: CurrencyCode,                   // NGN
  provider: z.string().nullable(),                  // merchantKey of the remittance provider
  referenceRate: z.string(),                        // decimal string, quote per 1 base
  referenceDate: IsoDate,
  effectiveRate: z.string(),
  spreadBps: z.number().int(),                      // ≥ 0 after clamp, basis points
  fxLossMinor: MinorUnits,                          // in the outflow currency, includes explicit fee
  explicitFeeMinor: MinorUnits,
  score: z.number(),                                // matcher score, lower = better
  status: z.enum(["suggested", "confirmed", "rejected", "manual"]),
  recipientLabel: z.string().max(40).nullable(),    // "Mama" – user-entered, stays on device
}).strict();

export const Goal = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  name: z.string().max(60),                         // "Japa fund", "Mama's roof"
  target: Money,
  saved: Money,
  targetDate: IsoDate.nullable(),
  monthlyContribution: Money.nullable(),            // user-entered; else derived (§6.15)
  createdAt: z.iso.datetime(),
  archived: z.boolean(),
}).strict();

export const Profile = z.object({
  schemaVersion: z.literal(1),
  id: z.literal("me"),
  displayName: z.string().max(40).nullable(),        // used for "{name}! {name}!" — device only
  watchmanName: z.string().min(1).max(24).default("Maigadi"),
  silhouette: z.object({
    head: z.enum(["round", "oval", "long"]),
    hair: z.enum(["short", "locs", "bun", "headwrap", "cap", "none"]),
    build: z.enum(["slim", "average", "broad"]),
    glasses: z.boolean(),
  }).strict(),
  occupation: z.object({ bucket: z.enum(["salaried", "civil-servant", "trader", "artisan", "gig-driver-rider", "health-worker", "tech", "student", "creative", "business-owner", "unemployed", "other"]), freeText: z.string().max(80).nullable() }).strict(),
  incomePattern: z.array(z.enum(["monthly-salary", "weekly-pay", "daily-sales", "gig-payouts", "remittance-received", "irregular", "allowance"])),
  payday: z.number().int().min(1).max(31).nullable(),
  country: z.string().length(2),                    // "NG", "PT", "GB" …
  timezone: IanaTz,                                 // default from country: NG → Africa/Lagos, PT → Europe/Lisbon, GB → Europe/London
  currencies: z.array(CurrencyCode).min(1),
  homeCurrency: CurrencyCode,                       // display/aggregation currency for totals
  familyAbroad: z.object({
    sends: z.boolean(),
    receives: z.boolean(),
    corridor: z.string().regex(/^[A-Z]{3}>[A-Z]{3}$/).nullable(), // "EUR>NGN"
    typicalAmount: Money.nullable(),
    frequency: z.enum(["weekly", "monthly", "quarterly", "occasional"]).nullable(),
    recipientLabel: z.string().max(40).nullable(),
  }).strict(),
  goalIds: z.array(z.string()),
  weakestHabit: SpiritId.nullable(),
  deliveryBaselineMonthly: Money.nullable(),        // Mr All-Of-You baseline (§6.9)
  tone: Tone,
  locale: Locale,
  confirmedAt: z.iso.datetime().nullable(),    // "Na you be this?" confirmed
}).strict();

export const ChatThread = z.object({
  schemaVersion: z.literal(1), id: z.string(), title: z.string().max(80),
  scopeInstanceId: z.string().nullable(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
}).strict();

export const ChatMessage = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  threadId: z.string(),
  role: z.enum(["user", "assistant", "system-note"]),
  parts: z.array(z.unknown()),                      // AI SDK 7 UIMessage parts, validated by Part 3
  renderedText: z.string(),                         // final text after fact-slot filling (what the user saw)
  model: z.string().nullable(),                     // "anthropic:claude-haiku-5-5" | "elders" | null for user
  locale: Locale,
  tone: Tone,
  createdAt: z.iso.datetime(),
}).strict();

export const Settings = z.object({
  schemaVersion: z.literal(1),
  id: z.literal("settings"),
  locale: Locale,
  view: z.enum(["village", "calm"]),
  calmTheme: z.enum(["light", "dark", "system"]),
  fxTier: z.enum(["auto", "full", "standard", "lite"]),
  fxTierAuto: z.enum(["full", "standard", "lite"]).nullable(),
  fxTierAutoCheckedAt: z.iso.datetime().nullable(),
  stillVillage: z.boolean(),                        // in-app reduced motion
  sound: z.object({ on: z.boolean(), master: z.number().min(0).max(1), ambience: z.number().min(0).max(1), sfx: z.number().min(0).max(1), ui: z.number().min(0).max(1) }).strict(),
  haptics: z.boolean(),
  showAmountsOnShare: z.boolean(),
  aiConsent: z.object({
    granted: z.boolean(),
    grantedAt: z.iso.datetime().nullable(),
    shareAggregates: z.boolean(),
    shareRedactedLines: z.boolean(),
    visionOptIn: z.boolean(),
  }).strict(),
  byokProvider: z.enum(["anthropic", "openai", "google", "openrouter", "bedrock"]).nullable(), // the KEY itself is in sessionStorage only
  lastBatchId: z.string().nullable(),
  onboardingDone: z.boolean(),
}).strict();

export const ParserRecipe = z.object({
  schemaVersion: z.literal(1),
  layoutFingerprint: z.string().length(64),         // primary key (§5.10.2)
  origin: z.enum(["ai", "user"]),
  bankLabel: z.string().max(60).nullable(),
  sourceKind: SourceKind,
  headerRowIndex: z.number().int().nonnegative(),   // index into the Grid
  dataStartRow: z.number().int().nonnegative(),
  columns: z.array(z.object({ index: z.number().int().nonnegative(), role: ColumnRole }).strict()),
  signConvention: z.enum(["separate-debit-credit", "negative-is-out", "positive-is-out", "drcr-column", "drcr-suffix", "type-column"]),
  typeOutValues: z.array(z.string().max(30)).max(20),   // for type-column, e.g. ["DR","DEBIT","Débito"]
  dateFormat: z.enum(["DMY", "MDY", "YMD"]),
  dateHasTime: z.boolean(),
  decimalSeparator: z.enum([".", ","]),
  thousandsSeparator: z.enum([",", ".", " ", "'", ""]),
  fixedCurrency: CurrencyCode.nullable(),
  skipRowContains: z.array(z.string().max(40)).max(20), // plain substrings, case-insensitive — NOT regex (no ReDoS)
  rowOrder: z.enum(["asc", "desc", "unknown"]),
  createdAt: z.iso.datetime(),
  timesUsed: z.number().int(),
}).strict();

export const FxRateRecord = z.object({
  key: z.string(),                 // `${base}:${quote}:${date}`
  base: CurrencyCode, quote: CurrencyCode, date: IsoDate,
  rate: z.string(),                // decimal string, quote units per 1 base unit
  source: z.enum(["frankfurter", "snapshot", "cross-usd", "cross-eur"]),
  providerDate: IsoDate,           // the business day the provider actually published
  fetchedAt: z.iso.datetime(),
}).strict();

export const TaleBook = z.object({
  schemaVersion: z.literal(1),
  month: z.string().regex(/^\d{4}-\d{2}$/),   // primary key
  part: z.number().int().positive(),          // "PART n"
  locale: Locale, tone: Tone,
  factSlots: z.record(z.string(), z.string()),// code-filled values
  narrative: z.record(z.string(), z.string().max(220)), // model-written page text, or template text
  model: z.string(),
  createdAt: z.iso.datetime(),
}).strict();

// Supporting records for the Dexie schema (BUILD.md Part 2 §4.14).

export const SpiritHistoryRow = z
  .object({
    id: z.string(),
    instanceId: z.string(),
    batchId: z.string(),
    monthlyCostMinor: MinorUnits,
    currency: CurrencyCode,
    computedAt: z.iso.datetime(),
  })
  .strict();

export const CashLog = z
  .object({
    id: z.string(),
    date: IsoDate,
    amountMinor: MinorUnits,
    currency: CurrencyCode,
    note: z.string().max(60),
  })
  .strict();

export const SpendCap = z
  .object({
    id: z.string(),
    spiritId: SpiritId,
    subjectKey: z.string(),
    kind: z.enum(["cap", "curfew", "deposit-cap", "cash-envelope"]),
    period: z.enum(["week", "month"]),
    limit: Money.nullable(),
    window: z.object({ start: LocalTime, end: LocalTime }).strict().nullable(),
    active: z.boolean(),
    createdAt: z.iso.datetime(),
  })
  .strict();
