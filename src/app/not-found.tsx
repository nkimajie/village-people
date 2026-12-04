import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("404");
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <span aria-hidden="true" className="text-5xl">
        🦉
      </span>
      <h1 className="font-display text-3xl">{t("title")}</h1>
      <p className="max-w-md">{t("body")}</p>
      <Link href="/" className="rounded-md border border-current px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2">
        {t("home")}
      </Link>
    </main>
  );
}
