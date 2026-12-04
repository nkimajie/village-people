import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { VillageDb } from "@/db/db";
import { findByFingerprint, listTransactions, putTransactions } from "@/db/repo/transactions";
import type { Transaction } from "@/domain/types";

/** Labelled synthetic row: fictional account at Lantern Microfinance Bank. */
function tx(over: Partial<Transaction> & Pick<Transaction, "id" | "postedDate">): Transaction {
  return {
    schemaVersion: 1,
    statementId: "s1",
    accountId: "acc-lantern",
    valueDate: null,
    localTime: null,
    timePrecision: "date",
    tz: "Africa/Lagos",
    direction: "out",
    amountMinor: 5000 as Transaction["amountMinor"],
    currency: "NGN" as Transaction["currency"],
    feeMinor: null,
    balanceMinor: null,
    narration: "SMS ALERT CHARGES",
    reference: null,
    counterparty: null,
    merchantKey: null,
    channel: "fee",
    category: "bank-fees",
    categorySource: "rule",
    fx: null,
    raw: {},
    source: { kind: "csv", parserId: "tierB.headerMapper", tier: "B", fileId: "f1", page: null, row: 0 },
    fingerprint: "c".repeat(64),
    occurrence: 0,
    confidence: 0.98,
    flags: [],
    userNote: null,
    ...over,
  };
}

const database = new VillageDb("village-demo");

afterEach(async () => {
  await database.transactions.clear();
});

describe("transactions repo", () => {
  it("returns rows chronologically and filters by range and account", async () => {
    await putTransactions(database, [
      tx({ id: "b", postedDate: "2026-03-05" as Transaction["postedDate"] }),
      tx({ id: "a", postedDate: "2026-03-01" as Transaction["postedDate"], localTime: "10:00" }),
      tx({ id: "c", postedDate: "2026-04-01" as Transaction["postedDate"], accountId: "acc-other" }),
    ]);
    expect((await listTransactions(database)).map((t) => t.id)).toEqual(["a", "b", "c"]);
    expect((await listTransactions(database, { from: "2026-03-02", to: "2026-03-31" })).map((t) => t.id)).toEqual(["b"]);
    expect((await listTransactions(database, { accountIds: ["acc-other"] })).map((t) => t.id)).toEqual(["c"]);
  });

  it("finds an existing row by fingerprint and occurrence on the same account only", async () => {
    await putTransactions(database, [tx({ id: "a", postedDate: "2026-03-01" as Transaction["postedDate"] })]);
    expect((await findByFingerprint(database, "acc-lantern", "c".repeat(64), 0))?.id).toBe("a");
    expect(await findByFingerprint(database, "acc-lantern", "c".repeat(64), 1)).toBeUndefined();
    expect(await findByFingerprint(database, "acc-other", "c".repeat(64), 0)).toBeUndefined();
  });

  it("rejects invalid rows and writes nothing", async () => {
    await expect(putTransactions(database, [tx({ id: "z", postedDate: "2026-03-01" as Transaction["postedDate"], amountMinor: -5 as Transaction["amountMinor"] })])).rejects.toThrow();
    expect(await database.transactions.count()).toBe(0);
  });
});
