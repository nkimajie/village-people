import type { Locale } from "@/i18n/locales";
import { Settings as SettingsSchema } from "@/domain/schemas.app";
import type { Settings } from "@/domain/types";
import type { VillageDb } from "../db";

export interface DeviceEnv {
  prefersReducedMotion: boolean;
  coarsePointer: boolean;
}

/** Defaults from BUILD.md Part 2 §4.11. Sound is muted by default. */
export function defaultSettings(locale: Locale, env: DeviceEnv): Settings {
  return {
    schemaVersion: 1,
    id: "settings",
    locale,
    view: "village",
    calmTheme: "system",
    fxTier: "auto",
    fxTierAuto: null,
    fxTierAutoCheckedAt: null,
    stillVillage: env.prefersReducedMotion,
    sound: { on: false, master: 0.6, ambience: 0.35, sfx: 0.7, ui: 0.5 },
    haptics: env.coarsePointer,
    showAmountsOnShare: false,
    aiConsent: { granted: false, grantedAt: null, shareAggregates: false, shareRedactedLines: false, visionOptIn: false },
    byokProvider: null,
    lastBatchId: null,
    onboardingDone: false,
  };
}

export function browserEnv(): DeviceEnv {
  const mm = (q: string): boolean =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(q).matches;
  return { prefersReducedMotion: mm("(prefers-reduced-motion: reduce)"), coarsePointer: mm("(pointer: coarse)") };
}

/** Reads and validates the settings row; a missing row yields defaults for the given locale. */
export async function getSettings(db: VillageDb, fallbackLocale: Locale, env: DeviceEnv = browserEnv()): Promise<Settings> {
  const row = await db.settings.get("settings");
  return row === undefined ? defaultSettings(fallbackLocale, env) : SettingsSchema.parse(row);
}

/** Validates on write. */
export async function saveSettings(db: VillageDb, settings: Settings): Promise<void> {
  await db.settings.put(SettingsSchema.parse(settings));
}

/** Stores the chosen language, creating the settings row when needed. */
export async function setSettingsLocale(db: VillageDb, locale: Locale, env: DeviceEnv = browserEnv()): Promise<Settings> {
  return db.transaction("rw", db.settings, async () => {
    const next: Settings = { ...(await getSettings(db, locale, env)), locale };
    await saveSettings(db, next);
    return next;
  });
}
