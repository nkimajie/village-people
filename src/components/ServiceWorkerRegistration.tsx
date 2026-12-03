"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js in production builds. `npm run dev` deletes the generated worker, and registration is skipped
 * outside production so development never serves a stale shell.
 */
export function ServiceWorkerRegistration({ enabled }: { enabled: boolean }): null {
  useEffect(() => {
    if (!enabled || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
      console.warn("[sw] registration failed", error);
    });
  }, [enabled]);
  return null;
}
