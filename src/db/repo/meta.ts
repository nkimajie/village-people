import type { VillageDb } from "../db";

export async function getMeta<T>(database: VillageDb, key: string, parse: (v: unknown) => T): Promise<T | undefined> {
  const row = await database.meta.get(key);
  return row === undefined ? undefined : parse(row.value);
}

export async function setMeta(database: VillageDb, key: string, value: unknown): Promise<void> {
  await database.meta.put({ key, value });
}

export async function appSchemaVersion(database: VillageDb): Promise<number | undefined> {
  return getMeta(database, "appSchema", (v) => (typeof v === "number" ? v : Number.NaN));
}
