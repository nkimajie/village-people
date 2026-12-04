import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/features/i18n/LanguageSwitcher";

export default async function Home() {
  const t = await getTranslations();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-3xl font-semibold">{t("app.name")}</h1>
      <p className="max-w-md">{t("tag.main")}</p>
      <p className="max-w-md">{t("tag.sub")}</p>
      <LanguageSwitcher />
    </main>
  );
}
