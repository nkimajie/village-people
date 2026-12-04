import { z } from "zod";
import { ParsedStatement } from "@/domain/schemas";
import { ParserRecipe } from "@/domain/schemas.app";

/** Limits from Part 2 §5.2. */
export const LIMITS = {
  maxFileBytes: 25 * 1024 * 1024,
  maxPdfPages: 300,
  maxRows: 50_000,
  pageTimeoutMs: 4000,
  gridCacheSize: 5,
  gridCacheTtlMs: 10 * 60 * 1000,
} as const;

export const IngestErrorCode = z.enum(["unsupported", "empty", "corrupt", "too-large", "password-cancelled", "no-rows", "timeout"]);
export type IngestErrorCode = z.infer<typeof IngestErrorCode>;

/** Message key shown for each worker error (keys exist in all three message files). */
export const INGEST_ERROR_KEY: Record<IngestErrorCode, string> = {
  unsupported: "err.unsupported",
  empty: "err.parse",
  corrupt: "err.parse",
  "too-large": "err.tooBig",
  "password-cancelled": "err.password",
  "no-rows": "err.parse",
  timeout: "err.parse",
};

const JobOptions = z.object({ tzDefault: z.string(), localeHint: z.string() }).strict();

export const MainToWorker = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("parse-file"),
      jobId: z.string(),
      fileId: z.string(),
      name: z.string().max(200),
      bytes: z.instanceof(ArrayBuffer),
      password: z.string().optional(),
      recipe: ParserRecipe.optional(),
      options: JobOptions,
    })
    .strict(),
  z.object({ type: z.literal("parse-text"), jobId: z.string(), text: z.string().max(200_000), options: JobOptions }).strict(),
  z.object({ type: z.literal("apply-recipe"), jobId: z.string(), gridRef: z.string(), recipe: ParserRecipe }).strict(),
  z.object({ type: z.literal("password"), jobId: z.string(), password: z.string() }).strict(),
  z.object({ type: z.literal("cancel"), jobId: z.string() }).strict(),
  z.object({ type: z.literal("render-pages"), jobId: z.string(), fileId: z.string(), pages: z.array(z.number().int().positive()).max(5) }).strict(),
]);
export type MainToWorker = z.infer<typeof MainToWorker>;

export const AlertDraft = z
  .object({
    patternId: z.string(),
    bankId: z.string(),
    direction: z.enum(["in", "out"]),
    amountMinor: z.number().int().nonnegative(),
    currency: z.string(),
    date: z.string(),
    localTime: z.string().nullable(),
    maskedAccount: z.string().nullable(),
    narration: z.string(),
    balanceMinor: z.number().int().nullable(),
    rawText: z.string(),
  })
  .strict();
export type AlertDraft = z.infer<typeof AlertDraft>;

export const WorkerToMain = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("progress"),
      jobId: z.string(),
      phase: z.enum(["sniff", "read", "page", "rows", "reconcile", "done"]),
      page: z.number().int().optional(),
      pages: z.number().int().optional(),
      rows: z.number().int().optional(),
    })
    .strict(),
  z.object({ type: z.literal("need-password"), jobId: z.string(), reason: z.enum(["required", "incorrect"]) }).strict(),
  z.object({ type: z.literal("scanned"), jobId: z.string(), pages: z.array(z.number().int()) }).strict(),
  z.object({ type: z.literal("need-recipe"), jobId: z.string(), sample: z.array(z.array(z.string())), gridRef: z.string() }).strict(),
  z.object({ type: z.literal("result"), jobId: z.string(), parsed: ParsedStatement }).strict(),
  z.object({ type: z.literal("alerts"), jobId: z.string(), alerts: z.array(AlertDraft), unmatchedLines: z.array(z.string()) }).strict(),
  z.object({ type: z.literal("pages"), jobId: z.string(), images: z.array(z.object({ page: z.number().int(), mime: z.literal("image/jpeg"), bytes: z.instanceof(ArrayBuffer) }).strict()) }).strict(),
  z.object({ type: z.literal("error"), jobId: z.string(), code: IngestErrorCode, messageKey: z.string() }).strict(),
]);
export type WorkerToMain = z.infer<typeof WorkerToMain>;

export function errorMessage(jobId: string, code: IngestErrorCode): Extract<WorkerToMain, { type: "error" }> {
  return { type: "error", jobId, code, messageKey: INGEST_ERROR_KEY[code] };
}

/** Thrown inside job handlers to report a typed ingest error. */
export class IngestError extends Error {
  readonly code: IngestErrorCode;

  constructor(code: IngestErrorCode) {
    super(code);
    this.name = "IngestError";
    this.code = code;
  }
}
