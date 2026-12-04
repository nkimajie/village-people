"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { db } from "@/db/db";
import { setSettingsLocale } from "@/db/repo/settings";
import type { Locale } from "@/i18n/locales";
import { setLocale } from "@/i18n/setLocale";

export type SwitchState = "idle" | "pending" | "error";

/** Switches language: cookie (server action) → Dexie settings.locale → route refresh. Client state survives the refresh. */
export function useLocaleSwitch(): { state: SwitchState; switchTo: (locale: Locale) => void } {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const switchTo = useCallback(
    (locale: Locale) => {
      setFailed(false);
      startTransition(async () => {
        const res = await setLocale(locale);
        if (!res.ok) {
          setFailed(true);
          return;
        }
        try {
          await setSettingsLocale(db, locale);
        } catch (error) {
          // Blocked storage (private mode): the cookie still carries the choice, so the switch goes on.
          console.warn("[i18n] could not store the locale on this device", error);
        }
        router.refresh();
      });
    },
    [router],
  );

  return { state: failed ? "error" : isPending ? "pending" : "idle", switchTo };
}
