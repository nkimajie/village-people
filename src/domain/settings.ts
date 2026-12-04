import { z } from "zod";
import { LOCALES } from "@/i18n/locales";

export const LocaleSchema = z.enum(LOCALES);

/** Device settings record (BUILD.md Part 2 §4.11). One row with id "settings". */
export const SettingsSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.literal("settings"),
    locale: LocaleSchema,
    view: z.enum(["village", "calm"]),
    calmTheme: z.enum(["light", "dark", "system"]),
    fxTier: z.enum(["auto", "full", "standard", "lite"]),
    fxTierAuto: z.enum(["full", "standard", "lite"]).nullable(),
    fxTierAutoCheckedAt: z.iso.datetime().nullable(),
    stillVillage: z.boolean(),
    sound: z
      .object({
        on: z.boolean(),
        master: z.number().min(0).max(1),
        ambience: z.number().min(0).max(1),
        sfx: z.number().min(0).max(1),
        ui: z.number().min(0).max(1),
      })
      .strict(),
    haptics: z.boolean(),
    showAmountsOnShare: z.boolean(),
    aiConsent: z
      .object({
        granted: z.boolean(),
        grantedAt: z.iso.datetime().nullable(),
        shareAggregates: z.boolean(),
        shareRedactedLines: z.boolean(),
        visionOptIn: z.boolean(),
      })
      .strict(),
    byokProvider: z.enum(["anthropic", "openai", "google", "openrouter", "bedrock"]).nullable(),
    lastBatchId: z.string().nullable(),
    onboardingDone: z.boolean(),
  })
  .strict();

export type Settings = z.infer<typeof SettingsSchema>;
