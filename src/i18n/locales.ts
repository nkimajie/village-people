/** The one list of supported languages. Adding a language = one messages/<code>.json + one entry here. */
export const LOCALES = ["en", "pcm", "pt-PT"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export interface LocaleInfo {
  /** Name shown in the language picker, written in that language. */
  displayName: string;
  /** Locale used by Intl for numbers, money and dates. */
  intl: string;
  /** Value of `<html lang>`. */
  htmlLang: string;
}

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  en: { displayName: "English", intl: "en-NG", htmlLang: "en" },
  pcm: { displayName: "Naija Pidgin", intl: "en-NG", htmlLang: "pcm" },
  "pt-PT": { displayName: "Português (Portugal)", intl: "pt-PT", htmlLang: "pt-PT" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Cookie value → supported locale. Anything unknown falls back to English. */
export function resolveLocale(cookieValue: string | undefined | null): Locale {
  return isLocale(cookieValue) ? cookieValue : DEFAULT_LOCALE;
}

/** True when a locale cookie with a supported value exists, i.e. the user has already chosen. */
export function hasChosenLocale(cookieValue: string | undefined | null): boolean {
  return isLocale(cookieValue);
}
