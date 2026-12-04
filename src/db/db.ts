import Dexie, { type EntityTable } from "dexie";
import type {
  Account,
  Alert,
  BanishAction,
  CashLog,
  ChatMessage,
  ChatThread,
  Confirmation,
  FamilyDutyPair,
  FxRateRecord,
  Goal,
  ParserRecipe,
  Pledge,
  Profile,
  Settings,
  SpendCap,
  SpiritHistoryRow,
  SpiritInstance,
  Statement,
  StatementFile,
  TaleBook,
  Transaction,
  Triage,
} from "@/domain/types";
import { SCHEMA_VERSIONS, stampSchemaVersion } from "./migrations";

export const CURRENT_SCHEMA_VERSION = SCHEMA_VERSIONS.at(-1)?.version ?? 1;

export interface MetaRow {
  key: string;
  value: unknown;
}

export type DbName = "village" | "village-demo";

/** The on-device database (BUILD.md Part 2 §4.14). Version blocks come from migrations.ts and are never edited. */
export class VillageDb extends Dexie {
  accounts!: EntityTable<Account, "id">;
  files!: EntityTable<StatementFile, "id">;
  statements!: EntityTable<Statement, "id">;
  transactions!: EntityTable<Transaction, "id">;
  alerts!: EntityTable<Alert, "id">;
  spiritInstances!: EntityTable<SpiritInstance, "id">;
  spiritHistory!: EntityTable<SpiritHistoryRow, "id">;
  triage!: EntityTable<Triage, "instanceId">;
  banishActions!: EntityTable<BanishAction, "id">;
  pledges!: EntityTable<Pledge, "id">;
  confirmations!: EntityTable<Confirmation, "id">;
  familyDutyPairs!: EntityTable<FamilyDutyPair, "id">;
  goals!: EntityTable<Goal, "id">;
  profile!: EntityTable<Profile, "id">;
  chatThreads!: EntityTable<ChatThread, "id">;
  chatMessages!: EntityTable<ChatMessage, "id">;
  settings!: EntityTable<Settings, "id">;
  recipes!: EntityTable<ParserRecipe, "layoutFingerprint">;
  fxRates!: EntityTable<FxRateRecord, "key">;
  tales!: EntityTable<TaleBook, "month">;
  cashLogs!: EntityTable<CashLog, "id">;
  caps!: EntityTable<SpendCap, "id">;
  meta!: EntityTable<MetaRow, "key">;

  constructor(name: DbName) {
    super(name);
    for (const v of SCHEMA_VERSIONS) {
      const block = this.version(v.version).stores(v.stores);
      const upgrade = v.upgrade;
      if (upgrade !== undefined) block.upgrade(upgrade);
    }
    // `upgrade` only runs when an older database is opened; a brand-new database is stamped on populate.
    this.on("populate", (tx) => stampSchemaVersion(tx, CURRENT_SCHEMA_VERSION));
  }
}


/** Table names, in a stable order, for export, burn and counting. */
export const TABLE_NAMES = [
  "accounts",
  "files",
  "statements",
  "transactions",
  "alerts",
  "spiritInstances",
  "spiritHistory",
  "triage",
  "banishActions",
  "pledges",
  "confirmations",
  "familyDutyPairs",
  "goals",
  "profile",
  "chatThreads",
  "chatMessages",
  "settings",
  "recipes",
  "fxRates",
  "tales",
  "cashLogs",
  "caps",
  "meta",
] as const;

export type TableName = (typeof TABLE_NAMES)[number];

export const db = new VillageDb("village");
