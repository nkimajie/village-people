"use client";

import { FALLBACK_COPY } from "@/config/fallbackCopy";

export default function ErrorScreen({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const copy = FALLBACK_COPY.error;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <span aria-hidden="true" className="text-5xl">
        🏮
      </span>
      <h1 className="font-display text-3xl">{copy.title}</h1>
      <p className="max-w-md">{copy.body}</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md border border-current px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {copy.cta}
      </button>
    </main>
  );
}
