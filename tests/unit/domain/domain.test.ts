import { describe, expect, it } from "vitest";
import { ALL_CATEGORIES, CATEGORY_META, isDiscretionary, isIncome, isNeverLeak } from "@/domain/categories";
import { APP_ERROR_CODES, AppError, ERROR_MESSAGE_KEY, isAppErrorCode, toAppError } from "@/domain/errors";
import { accountKey, assignOccurrences, fingerprint, fingerprintPreimage, normaliseForFp, sha256Hex } from "@/domain/fingerprint";
import { isUlid, spiritInstanceId, ulid } from "@/domain/ids";
import * as S from "@/domain/schemas";
import * as A from "@/domain/schemas.app";
import { Category } from "@/domain/schemas";
import { flatten, loadMessages } from "../../../scripts/check-i18n";

describe("ids", () => {
  it("makes valid, time-sortable ULIDs", () => {
    const a = ulid(1_700_000_000_000);
    const b = ulid(1_700_000_000_001);
    expect(isUlid(a)).toBe(true);
    expect(a < b).toBe(true);
    expect(a.slice(0, 10)).toBe(ulid(1_700_000_000_000).slice(0, 10));
  });

  it("is random in the tail", () => {
    expect(ulid(5)).not.toBe(ulid(5));
  });

  it("rejects out-of-range times", () => {
    expect(() => ulid(-1)).toThrow(RangeError);
    expect(() => ulid(2 ** 48)).toThrow(RangeError);
  });

  it("builds stable spirit instance ids", () => {
    expect(spiritInstanceId("madam-debit-debit", "merchant", "netflix")).toBe("madam-debit-debit:merchant:netflix");
  });
});

describe("errors", () => {
  const en = flatten(loadMessages(process.cwd()).en);

  it("maps every code to a message key that exists", () => {
    for (const code of APP_ERROR_CODES) expect(en.has(ERROR_MESSAGE_KEY[code]), code).toBe(true);
  });

  it("carries code, detail and message key", () => {
    const e = new AppError("pdf_password", { file: "a.pdf" });
    expect(e.code).toBe("pdf_password");
    expect(e.detail).toEqual({ file: "a.pdf" });
    expect(e.messageKey).toBe("err.password");
    expect(e).toBeInstanceOf(Error);
  });

  it("recognises codes", () => {
    expect(isAppErrorCode("network")).toBe(true);
    expect(isAppErrorCode("nope")).toBe(false);
  });

  it("maps storage and network failures", () => {
    expect(toAppError(new DOMException("full", "QuotaExceededError")).code).toBe("storage_quota");
    expect(toAppError(new DOMException("no", "InvalidStateError")).code).toBe("storage_blocked");
    expect(toAppError(new TypeError("Failed to fetch")).code).toBe("network");
    expect(toAppError("weird").code).toBe("generic");
    const original = new AppError("ai_cap");
    expect(toAppError(original)).toBe(original);
  });
});

describe("categories", () => {
  it("covers every Category enum value", () => {
    expect([...ALL_CATEGORIES].sort()).toEqual([...Category.options].sort());
  });

  it("never treats family duty or own transfers as leaks", () => {
    expect(isNeverLeak("family-duty")).toBe(true);
    expect(isNeverLeak("transfer-self")).toBe(true);
    expect(isNeverLeak("bank-fees")).toBe(false);
  });

  it("marks discretionary spend and income", () => {
    expect(isDiscretionary("food-delivery")).toBe(true);
    expect(isDiscretionary("utilities-bills")).toBe(false);
    expect(isIncome("income-salary")).toBe(true);
    expect(Object.values(CATEGORY_META).every((m) => !(m.income && m.discretionary))).toBe(true);
  });
});

describe("fingerprint", () => {
  const base = { bankId: "gtbank", maskedNumber: "••4821", currency: "NGN", postedDate: "2026-03-01", direction: "out" as const, amountMinor: 500000 };

  it("normalises narrations", () => {
    expect(normaliseForFp("POS Purchase - Chowdeck/Lagos 123456789")).toBe("POSPURCHASECHOWDECKLAGOS");
    expect(normaliseForFp("NIP TRF 12345 ref")).toBe("NIPTRF12345REF");
    expect(normaliseForFp("x".repeat(50))).toHaveLength(32);
  });

  it("uses the masked number, else the currency, in the account key", () => {
    expect(accountKey("gtbank", "••4821", "NGN")).toBe("gtbank:••4821");
    expect(accountKey("revolut", null, "EUR")).toBe("revolut:EUR");
  });

  it("is a 64-char hex sha-256", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(await fingerprint(base, "Chowdeck")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("excludes the balance and the long references", () => {
    expect(fingerprintPreimage(base, "TRF REF 99887766 Mama")).toBe(fingerprintPreimage(base, "TRF REF 11223344 Mama"));
  });

  it("assigns occurrences per identical fingerprint", () => {
    expect(assignOccurrences(["a", "b", "a", "a", "b"])).toEqual([0, 0, 1, 2, 1]);
  });
});

describe("schemas", () => {
  it("export every record schema from BUILD.md Part 2 §4", () => {
    for (const n of ["Transaction", "Account", "StatementFile", "ParsedStatement", "Statement", "Alert", "Money", "SpiritId"]) {
      expect(n in S, n).toBe(true);
    }
    for (const n of ["SpiritInstance", "Triage", "BanishAction", "Pledge", "Confirmation", "FamilyDutyPair", "Goal", "Profile", "ChatThread", "ChatMessage", "Settings", "ParserRecipe", "FxRateRecord", "TaleBook"]) {
      expect(n in A, n).toBe(true);
    }
  });

  it("keeps money as safe integers and rejects floats", () => {
    expect(S.Money.safeParse({ amountMinor: 500, currency: "NGN" }).success).toBe(true);
    expect(S.Money.safeParse({ amountMinor: 5.5, currency: "NGN" }).success).toBe(false);
    expect(S.Money.safeParse({ amountMinor: 2 ** 60, currency: "NGN" }).success).toBe(false);
    expect(S.Money.safeParse({ amountMinor: 5, currency: "ngn" }).success).toBe(false);
  });

  it("lists exactly the 11 canonical spirits", () => {
    expect(S.SpiritId.options).toHaveLength(11);
  });

  it("validates dates and times", () => {
    expect(S.IsoDate.safeParse("2026-03-01").success).toBe(true);
    expect(S.IsoDate.safeParse("01/03/2026").success).toBe(false);
    expect(S.LocalTime.safeParse("23:59").success).toBe(true);
    expect(S.LocalTime.safeParse("24:00").success).toBe(false);
  });

  it("rejects unknown keys on strict records", () => {
    expect(A.Triage.safeParse({ schemaVersion: 1, instanceId: "x", state: "keep", updatedAt: "2026-03-01T10:00:00Z", extra: 1 }).success).toBe(false);
  });
});
