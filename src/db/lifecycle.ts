import type { VillageDb } from "./db";

/**
 * When another tab upgrades or deletes the database, close this connection and let the UI announce
 * "The village updated in another tab. Reloading…" before reloading.
 */
export function watchExternalChanges(database: VillageDb, onExternalChange: () => void): () => void {
  const handler = (): boolean => {
    database.close();
    onExternalChange();
    return false;
  };
  database.on("versionchange", handler);
  database.on("blocked", handler);
  return () => {
    database.on("versionchange").unsubscribe(handler);
    database.on("blocked").unsubscribe(handler);
  };
}

/** Total row count across every table (used by Burn verification and the export summary). */
export async function countAllRows(database: VillageDb): Promise<number> {
  const counts = await Promise.all(database.tables.map((t) => t.count()));
  return counts.reduce((a, b) => a + b, 0);
}
