"use client";

import { useTranslations } from "next-intl";

export default function ErrorScreen({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("err");
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <span aria-hidden="true" className="text-5xl">
        🏮
      </span>
      <h1 className="font-display text-3xl">{t("route")}</h1>
      <p className="max-w-md">{t("network")}</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md border border-current px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {t("retry")}
      </button>
    </main>
  );
}
