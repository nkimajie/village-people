import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { CURRENT_SCHEMA_VERSION, TABLE_NAMES, VillageDb } from "@/db/db";
import { countAllRows, watchExternalChanges } from "@/db/lifecycle";
import { SCHEMA_VERSIONS, V1_STORES } from "@/db/migrations";
import { appSchemaVersion } from "@/db/repo/meta";
import type { StatementFile } from "@/domain/types";

const opened: VillageDb[] = [];
const open = (): VillageDb => {
  const d = new VillageDb("village-demo");
  opened.push(d);
  return d;
};

afterEach(async () => {
  for (const d of opened.splice(0)) d.close();
  await Dexie.delete("village-demo");
});

describe("schema", () => {
  it("declares every table of Part 2 §4.14", () => {
    expect(Object.keys(V1_STORES).sort()).toEqual([...TABLE_NAMES].sort());
    expect(TABLE_NAMES).toHaveLength(23);
  });

  it("has strictly increasing version blocks", () => {
    const versions = SCHEMA_VERSIONS.map((v) => v.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
    expect(CURRENT_SCHEMA_VERSION).toBe(versions.at(-1));
  });

  it("opens with every table and stamps appSchema on a fresh database", async () => {
    const d = open();
    await d.open();
    expect(d.tables.map((t) => t.name).sort()).toEqual([...TABLE_NAMES].sort());
    expect(await appSchemaVersion(d)).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("indexes transactions by fingerprint and occurrence", async () => {
    const d = open();
    await d.open();
    const idx = d.transactions.schema.indexes.map((i) => i.name);
    expect(idx).toContain("[fingerprint+occurrence]");
    expect(idx).toContain("[accountId+postedDate]");
  });

  it("rejects a second file with the same sha256", async () => {
    const d = open();
    await d.open();
    const file: StatementFile = {
      schemaVersion: 1,
      id: "f1",
      name: "a.csv",
      sizeBytes: 1,
      sniffedType: "csv",
      sha256: "a".repeat(64),
      pageCount: null,
      encrypted: false,
      scannedPages: [],
      addedAt: "2026-03-01T00:00:00.000Z",
    };
    await d.files.add(file);
    await expect(d.files.add({ ...file, id: "f2" })).rejects.toThrow();
  });

  it("counts rows across tables", async () => {
    const d = open();
    await d.open();
    expect(await countAllRows(d)).toBe(1);
  });

  it("closes and notifies when another connection deletes the database", async () => {
    const d = open();
    await d.open();
    let notified = 0;
    const stop = watchExternalChanges(d, () => {
      notified += 1;
    });
    await Dexie.delete("village-demo");
    expect(notified).toBe(1);
    expect(d.isOpen()).toBe(false);
    stop();
  });
});
