import Dexie, { type EntityTable } from "dexie";
import type { Settings } from "@/domain/settings";

export interface MetaRow {
  key: string;
  value: unknown;
}

/**
 * The on-device database. Settings and meta exist from the i18n spec; ingestion task 4 adds the remaining
 * tables of BUILD.md Part 2 §4.14 to this version-1 block (nothing has shipped, so no migration is needed yet).
 */
export class VillageDb extends Dexie {
  settings!: EntityTable<Settings, "id">;
  meta!: EntityTable<MetaRow, "key">;

  constructor(name: "village" | "village-demo") {
    super(name);
    this.version(1).stores({
      settings: "id",
      meta: "key",
    });
  }
}

export const db = new VillageDb("village");
