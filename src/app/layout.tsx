import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorkerRegistration enabled={IS_PRODUCTION} />
      </body>
    </html>
  );
}
