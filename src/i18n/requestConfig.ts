import { LOCALE_COOKIE, resolveLocale, type Locale } from "./locales";
import { loadMessages, type Messages } from "./messages";
import { onIntlError } from "./onError";

export interface ResolvedRequestConfig {
  locale: Locale;
  messages: Messages;
  onError: typeof onIntlError;
}

/** Locale from the NEXT_LOCALE cookie (en when absent or unknown) plus that locale's messages. */
export async function buildRequestConfig(readCookie: (name: string) => string | undefined): Promise<ResolvedRequestConfig> {
  const locale = resolveLocale(readCookie(LOCALE_COOKIE));
  return { locale, messages: await loadMessages(locale), onError: onIntlError };
}
