import { z } from "zod";
import { LOCALES } from "@/i18n/locales";

// Persisted and boundary schemas, part 1: primitives, enumerations and ingestion records (BUILD.md Part 2 §4.1–§4.5).
// Every type in src/domain/types.ts is z.infer of a schema here or in schemas.app.ts.

// ISO 4217 code, upper case. The supported set is the union of all currencies the app can parse;
// formatting works for any valid code via Intl.
export const CurrencyCode = z.string().regex(/^[A-Z]{3}$/).brand<"CurrencyCode">();

// Money is ALWAYS an integer count of minor units (kobo, cent, penny). Never a float.
export const MinorUnits = z.number().int().refine(Number.isSafeInteger, "unsafe integer").brand<"MinorUnits">();

export const Money = z.object({ amountMinor: MinorUnits, currency: CurrencyCode }).strict();

// Calendar date in the statement's own timezone, "YYYY-MM-DD".
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).brand<"IsoDate">();
// Local wall-clock time "HH:mm" or "HH:mm:ss".
export const LocalTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/);
export const TimePrecision = z.enum(["second", "minute", "date"]); // "date" = no time-of-day known
export const IanaTz = z.string().min(3); // validated with Intl.DateTimeFormat at parse time

export const Direction = z.enum(["in", "out"]);
export const Channel = z.enum([
  "card", "pos", "atm", "transfer", "ussd", "direct-debit", "standing-order",
  "fee", "interest", "fx-exchange", "airtime-data", "bill", "cash-deposit", "reversal", "other",
]);
export const Category = z.enum([
  "income-salary", "income-gig", "income-sales", "income-family", "income-other",
  "family-duty",          // remittance to family (never a leak)
  "transfer-self",        // between the user's own accounts / FX legs
  "transfer-other",
  "food-delivery", "eating-out", "groceries",
  "subscription", "airtime-data", "utilities-bills", "transport", "shopping",
  "betting", "loan-repayment", "loan-disbursement", "interest-fees", "bank-fees",
  "cash", "rent-housing", "health", "education", "savings-investment", "charity-gift",
  "uncategorised",
]);
export const SourceKind = z.enum(["pdf-text", "pdf-vision", "xlsx", "xls", "xls-html", "csv", "sms", "email-alert", "manual", "demo"]);
export const ParserTier = z.enum(["A", "B", "C", "D", "vision", "sms"]);
export const SpiritId = z.enum([
  "currency-vampire", "madam-debit-debit", "midnight-spender", "kobo-termites", "fake-alert-ghost",
  "mr-all-of-you", "bush-baby", "bunk-shaker", "harmattan-haze", "odds-whisperer", "echo-debit",
]);
export const TriageState = z.enum(["untriaged", "keep", "banish", "not-sure"]);
export const Locale = z.enum(LOCALES);
export const Tone = z.enum(["gentle", "straight", "roast"]);

export const TransactionSource = z.object({
  kind: SourceKind,
  parserId: z.string(),                 // e.g. "tierA.gtbank.pdf", "tierB.headerMapper", "tierC.recipe:<fp>", "sms.access"
  tier: ParserTier,
  fileId: z.string().nullable(),        // StatementFile.id; null for pasted alerts
  page: z.number().int().positive().nullable(),
  row: z.number().int().nonnegative(),  // row index inside the page/sheet/paste
}).strict();

export const Transaction = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),                       // ulid
  statementId: z.string(),
  accountId: z.string(),                // Account.id
  postedDate: IsoDate,                  // booking date
  valueDate: IsoDate.nullable(),
  localTime: LocalTime.nullable(),      // wall-clock time in `tz`
  timePrecision: TimePrecision,
  tz: IanaTz,                           // statement timezone (bank country default, user can override)
  direction: Direction,
  amountMinor: MinorUnits.refine(v => v > 0, "amount must be positive; sign is in direction"),
  currency: CurrencyCode,
  feeMinor: MinorUnits.nullable(),      // explicit fee column (Revolut "Fee", Wise "Total fees"), same currency
  balanceMinor: MinorUnits.nullable(),  // running balance after this row, may be negative
  narration: z.string().max(500),       // cleaned description, whitespace collapsed
  reference: z.string().max(120).nullable(),
  counterparty: z.string().max(160).nullable(),
  merchantKey: z.string().nullable(),   // canonical merchant id from src/merchants (e.g. "netflix")
  channel: Channel,
  category: Category,
  categorySource: z.enum(["rule", "merchant", "ai", "user"]),
  fx: z.object({                        // present for exchange legs / card spends in foreign currency
    originalAmountMinor: MinorUnits,
    originalCurrency: CurrencyCode,
    statedRate: z.string().nullable(),  // decimal string as printed by the bank
    legGroupId: z.string().nullable(),  // pairs the two legs of an in-account exchange
  }).strict().nullable(),
  raw: z.record(z.string(), z.string()),// original cells keyed by original header (kept ON DEVICE only)
  source: TransactionSource,
  fingerprint: z.string().length(64),   // sha-256 hex, §5.13
  occurrence: z.number().int().nonnegative(), // nth identical fingerprint within the same statement
  confidence: z.number().min(0).max(1),
  flags: z.array(z.enum([
    "reconcile-mismatch", "date-ambiguous", "amount-repaired", "sign-inferred", "vision",
    "user-edited", "duplicate-merged", "reversal", "failed-transfer", "pending-excluded",
  ])),
  userNote: z.string().max(200).nullable(),
}).strict();

export const Account = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  bankId: z.string(),                    // "gtbank", "revolut", "unknown", "lantern-mfb" …
  label: z.string().max(60),             // user-editable, e.g. "GTBank salary"
  currency: CurrencyCode,                // primary currency; multi-currency wallets create one Account per currency
  maskedNumber: z.string().max(12).nullable(), // last 4 only, e.g. "••4821"
  holderNameHash: z.string().nullable(), // sha-256 of normalised holder name, for redaction matching (Part 3)
  country: z.string().length(2).nullable(),
  createdAt: z.iso.datetime(),
}).strict();

export const StatementFile = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  name: z.string().max(200),
  sizeBytes: z.number().int().nonnegative(),
  sniffedType: z.enum(["pdf", "xlsx", "xls", "xls-html", "csv", "txt", "unknown"]),
  sha256: z.string().length(64),         // of the bytes; used to reject re-uploading the same file
  pageCount: z.number().int().nullable(),
  encrypted: z.boolean(),
  scannedPages: z.array(z.number().int()),
  addedAt: z.iso.datetime(),
  // The file BYTES are never persisted. Only this metadata is.
}).strict();

export const ColumnRole = z.enum([
  "date", "valueDate", "time", "datetime", "narration", "reference", "counterparty",
  "debit", "credit", "amount", "signedAmount", "drcr", "type", "balance", "currency", "fee",
  "originalAmount", "originalCurrency", "rate", "state", "category", "ignore",
]);

export const ParsedStatement = z.object({
  fileId: z.string(),
  bankId: z.string(),
  parserId: z.string(),
  tier: ParserTier,
  accountHint: z.object({ currency: CurrencyCode, maskedNumber: z.string().nullable(), holderName: z.string().nullable() }).strict(),
  period: z.object({ from: IsoDate, to: IsoDate }).strict(),
  openingBalanceMinor: MinorUnits.nullable(),
  closingBalanceMinor: MinorUnits.nullable(),
  rows: z.array(Transaction.omit({ id: true, statementId: true, accountId: true })),
  columnMap: z.record(z.string(), ColumnRole),   // original header → role
  dateOrder: z.enum(["DMY", "MDY", "YMD"]),
  rowOrder: z.enum(["asc", "desc"]),
  reconciliation: z.object({ checked: z.number().int(), matched: z.number().int(), ratio: z.number(), swappedDrCr: z.boolean() }).strict(),
  confidence: z.number().min(0).max(1),
  needsScribe: z.boolean(),
  warnings: z.array(z.object({ code: z.string(), messageKey: z.string(), params: z.record(z.string(), z.string()) }).strict()),
  layoutFingerprint: z.string().length(64),
}).strict();

export const Statement = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  fileId: z.string().nullable(),          // null for pasted alerts batches
  accountId: z.string(),
  bankId: z.string(),
  parserId: z.string(),
  tier: ParserTier,
  periodFrom: IsoDate,
  periodTo: IsoDate,
  txCount: z.number().int(),
  confidence: z.number(),
  reviewedInScribe: z.boolean(),
  importedAt: z.iso.datetime(),
  uploadBatchId: z.string(),              // one "Wake the Village" = one batch
}).strict();

export const Alert = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  batchId: z.string(),
  patternId: z.string(),                  // registry id or "ai-fallback"
  bankId: z.string(),
  direction: Direction,
  amountMinor: MinorUnits,
  currency: CurrencyCode,
  date: IsoDate,
  localTime: LocalTime.nullable(),
  maskedAccount: z.string().nullable(),
  narration: z.string().max(300),
  balanceMinor: MinorUnits.nullable(),
  rawText: z.string().max(1000),          // on device only
  suspicionSignals: z.array(z.enum([
    "no-statement-match", "link-in-text", "non-bank-sender-format", "balance-inconsistent",
    "masked-account-mismatch", "amount-format-odd", "urgency-words", "reversed-later",
  ])),
  matchedTransactionId: z.string().nullable(),
}).strict();
