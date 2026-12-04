import { StatementFile as StatementFileSchema } from "@/domain/schemas";
import type { StatementFile } from "@/domain/types";
import type { VillageDb } from "../db";

/** True when exactly these bytes were already imported (toast `ingest.same_file`). */
export async function isSameFileImported(database: VillageDb, sha256: string): Promise<boolean> {
  return (await database.files.where("sha256").equals(sha256).count()) > 0;
}

/** Stores file metadata only. The bytes are never persisted. */
export async function addFile(database: VillageDb, file: StatementFile): Promise<void> {
  await database.files.add(StatementFileSchema.parse(file));
}
