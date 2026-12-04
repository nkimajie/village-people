"use client";

import { useLocale, useTranslations } from "next-intl";
import { LOCALE_INFO, LOCALES, resolveLocale } from "@/i18n/locales";
import { useLocaleSwitch } from "./useLocaleSwitch";

/** Language menu for the TopBar and Settings. Each name is shown in its own language with a matching lang attribute. */
export function LanguageSwitcher() {
  const t = useTranslations();
  const current = resolveLocale(useLocale());
  const { state, switchTo } = useLocaleSwitch();
  return (
    <div className="flex flex-col items-center gap-2">
      <label htmlFor="language-select" className="text-sm">
        {t("set.language")}
      </label>
      <select
        id="language-select"
        value={current}
        disabled={state === "pending"}
        aria-busy={state === "pending"}
        onChange={(e) => {
          switchTo(resolveLocale(e.target.value));
        }}
        className="rounded-md border border-current bg-[#0B1020] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={LOCALE_INFO[l].htmlLang}>
            {LOCALE_INFO[l].displayName}
          </option>
        ))}
      </select>
      <p role="status" aria-live="polite" className="min-h-5 text-sm">
        {state === "error" ? t("err.generic") : ""}
      </p>
    </div>
  );
}
