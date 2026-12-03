import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { LOCALE_INFO, resolveLocale } from "@/i18n/locales";
import { BRAND } from "@/config/brand";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { IS_PRODUCTION } from "@/config/runtime";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: BRAND.title,
  description: BRAND.tagline,
  applicationName: BRAND.name,
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#0B1020",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = resolveLocale(await getLocale());
  return (
    <html lang={LOCALE_INFO[locale].htmlLang} className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        <ServiceWorkerRegistration enabled={IS_PRODUCTION} />
      </body>
    </html>
  );
}
