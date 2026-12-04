import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "@/db/db";
import { demoDb } from "@/db/demoDb";
import { addFile, isSameFileImported } from "@/db/repo/files";
import { setMeta } from "@/db/repo/meta";

describe("demo isolation", () => {
  it("uses two different databases", () => {
    expect(db.name).toBe("village");
    expect(demoDb.name).toBe("village-demo");
  });

  it("writes to the demo database never appear in the user's village", async () => {
    await setMeta(demoDb, "demoOnly", true);
    await addFile(demoDb, {
      schemaVersion: 1,
      id: "demo-file",
      name: "ada.csv",
      sizeBytes: 10,
      sniffedType: "csv",
      sha256: "b".repeat(64),
      pageCount: null,
      encrypted: false,
      scannedPages: [],
      addedAt: "2026-03-01T00:00:00.000Z",
    });
    expect(await isSameFileImported(demoDb, "b".repeat(64))).toBe(true);
    expect(await isSameFileImported(db, "b".repeat(64))).toBe(false);
    expect(await db.meta.get("demoOnly")).toBeUndefined();
  });

  it("validates file metadata on write", async () => {
    await expect(addFile(demoDb, { id: "x" } as never)).rejects.toThrow();
  });
});
