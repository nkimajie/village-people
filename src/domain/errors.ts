/** Every handled failure maps to one of these codes and to the message key `err.<messageKey>`. */
export const APP_ERROR_CODES = [
  "parse_unknown_layout",
  "pdf_password",
  "pdf_scanned",
  "file_too_large",
  "unsupported_format",
  "network",
  "ai_cap",
  "ai_rate",
  "ai_unavailable",
  "fx_stale",
  "storage_quota",
  "storage_blocked",
  "worker_crash",
  "generic",
] as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[number];

/** Message key under `err.*` shown for each code (keys exist in all three message files). */
export const ERROR_MESSAGE_KEY: Record<AppErrorCode, string> = {
  parse_unknown_layout: "err.unsupported",
  pdf_password: "err.password",
  pdf_scanned: "err.parse",
  file_too_large: "err.tooBig",
  unsupported_format: "err.unsupported",
  network: "err.network",
  ai_cap: "err.ai_cap",
  ai_rate: "err.rate",
  ai_unavailable: "err.ai_cap",
  fx_stale: "err.network",
  storage_quota: "err.storage",
  storage_blocked: "err.storage",
  worker_crash: "err.generic",
  generic: "err.generic",
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly detail: Record<string, string>;

  constructor(code: AppErrorCode, detail: Record<string, string> = {}, options?: { cause?: unknown }) {
    super(code, options);
    this.name = "AppError";
    this.code = code;
    this.detail = detail;
  }

  get messageKey(): string {
    return ERROR_MESSAGE_KEY[this.code];
  }
}

export function isAppErrorCode(value: unknown): value is AppErrorCode {
  return typeof value === "string" && (APP_ERROR_CODES as readonly string[]).includes(value);
}

/** Maps any thrown value to an AppError, recognising browser storage failures. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const name = error instanceof Error || (typeof error === "object" && error !== null && "name" in error) ? String((error).name) : "";
  if (name === "QuotaExceededError") return new AppError("storage_quota", {}, { cause: error });
  if (name === "InvalidStateError" || name === "SecurityError" || name === "MissingAPIError") {
    return new AppError("storage_blocked", {}, { cause: error });
  }
  if (name === "TypeError" && error instanceof Error && /fetch|network/i.test(error.message)) {
    return new AppError("network", {}, { cause: error });
  }
  return new AppError("generic", {}, { cause: error });
}
