import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { VillageDb } from "@/db/db";
import { defaultSettings, getSettings, saveSettings, setSettingsLocale } from "@/db/repo/settings";

const env = { prefersReducedMotion: false, coarsePointer: true };
const db = new VillageDb("village-demo");

afterEach(async () => {
  await db.settings.clear();
});

describe("settings repo", () => {
  it("returns defaults when no row exists: muted, no AI consent", async () => {
    const s = await getSettings(db, "pcm", env);
    expect(s.locale).toBe("pcm");
    expect(s.sound.on).toBe(false);
    expect(s.aiConsent.granted).toBe(false);
    expect(s.haptics).toBe(true);
    expect(s.stillVillage).toBe(false);
  });

  it("stores the locale and keeps other settings", async () => {
    await saveSettings(db, { ...defaultSettings("en", env), view: "calm" });
    expect((await setSettingsLocale(db, "pt-PT", env)).locale).toBe("pt-PT");
    const stored = await getSettings(db, "en", env);
    expect(stored.locale).toBe("pt-PT");
    expect(stored.view).toBe("calm");
  });

  it("creates the row on first locale choice", async () => {
    await setSettingsLocale(db, "pcm", env);
    expect(await db.settings.count()).toBe(1);
  });

  it("rejects an invalid row on write", async () => {
    await expect(saveSettings(db, { ...defaultSettings("en", env), locale: "fr" as never })).rejects.toThrow();
  });

  it("rejects a corrupted stored row on read", async () => {
    await db.settings.put({ ...defaultSettings("en", env), view: "night" as never });
    await expect(getSettings(db, "en", env)).rejects.toThrow();
  });

  it("follows reduced motion for the still-village default", () => {
    expect(defaultSettings("en", { prefersReducedMotion: true, coarsePointer: false }).stillVillage).toBe(true);
  });
});
