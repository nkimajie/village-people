import type { Transaction as DexieTransaction } from "dexie";

/**
 * Schema history (Part 2 §4.14). Every change appends a version with its own upgrade; existing blocks are never edited.
 * Each upgrade is a pure row transform so it can be unit-tested by seeding the previous version.
 */
export interface SchemaVersion {
  version: number;
  stores: Record<string, string>;
  upgrade?: (tx: DexieTransaction) => Promise<void>;
}

export const V1_STORES: Record<string, string> = {
  accounts: "id, bankId, currency",
  files: "id, &sha256, addedAt",
  statements: "id, accountId, fileId, uploadBatchId, periodFrom, periodTo",
  transactions:
    "id, statementId, accountId, postedDate, [accountId+postedDate], [fingerprint+occurrence], merchantKey, category, currency, direction, *flags",
  alerts: "id, batchId, date, matchedTransactionId",
  spiritInstances: "id, spiritId, computedAt",
  spiritHistory: "id, instanceId, batchId, [instanceId+batchId]",
  triage: "instanceId, state",
  banishActions: "id, instanceId, spiritId, kind, confirmedByUserAt",
  pledges: "id, instanceId, spiritId, status, pledgedAt",
  confirmations: "id, pledgeId, batchId",
  familyDutyPairs: "id, outTxId, inTxId, status",
  goals: "id, archived",
  profile: "id",
  chatThreads: "id, updatedAt",
  chatMessages: "id, threadId, createdAt, [threadId+createdAt]",
  settings: "id",
  recipes: "layoutFingerprint, origin",
  fxRates: "key, [base+quote+date]",
  tales: "month",
  cashLogs: "id, date",
  caps: "id, spiritId, active",
  meta: "key",
};

/** Mirrors the Dexie version into the meta table so exports record the schema they came from. */
export async function stampSchemaVersion(tx: DexieTransaction, version: number): Promise<void> {
  await tx.table("meta").put({ key: "appSchema", value: version });
}

export const SCHEMA_VERSIONS: readonly SchemaVersion[] = [
  {
    version: 1,
    stores: V1_STORES,
    upgrade: (tx) => stampSchemaVersion(tx, 1),
  },
];
