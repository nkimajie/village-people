"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE, type Locale } from "./locales";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Server action: stores the chosen language in the NEXT_LOCALE cookie. The only cookie the app sets. */
export async function setLocale(locale: Locale): Promise<{ ok: true; locale: Locale } | { ok: false }> {
  if (!isLocale(locale)) return { ok: false };
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, { path: "/", maxAge: ONE_YEAR_SECONDS, sameSite: "lax", httpOnly: false });
  return { ok: true, locale };
}
