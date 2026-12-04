import { Transaction as TransactionSchema } from "@/domain/schemas";
import type { Transaction } from "@/domain/types";
import type { VillageDb } from "../db";

export interface TransactionQuery {
  from?: string;
  to?: string;
  accountIds?: readonly string[];
}

/** Chronological transactions, optionally filtered by date range and accounts. */
export async function listTransactions(database: VillageDb, q: TransactionQuery = {}): Promise<Transaction[]> {
  const from = q.from ?? "0000-00-00";
  const to = q.to ?? "9999-99-99";
  const rows = await database.transactions.where("postedDate").between(from, to, true, true).toArray();
  const accounts = q.accountIds === undefined ? null : new Set(q.accountIds);
  return rows
    .filter((r) => accounts === null || accounts.has(r.accountId))
    .sort((a, b) => a.postedDate.localeCompare(b.postedDate) || (a.localTime ?? "").localeCompare(b.localTime ?? "") || a.id.localeCompare(b.id));
}

/** Validates every row, then writes them in one transaction. */
export async function putTransactions(database: VillageDb, rows: readonly Transaction[]): Promise<void> {
  const valid = rows.map((r) => TransactionSchema.parse(r));
  await database.transaction("rw", database.transactions, async () => {
    await database.transactions.bulkPut(valid);
  });
}

/** Existing row with the same (fingerprint, occurrence) on the same account, for dedupe. */
export async function findByFingerprint(database: VillageDb, accountId: string, fingerprint: string, occurrence: number): Promise<Transaction | undefined> {
  const matches = await database.transactions.where("[fingerprint+occurrence]").equals([fingerprint, occurrence]).toArray();
  return matches.find((t) => t.accountId === accountId);
}
