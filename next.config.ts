import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** Missing message keys throw in e2e builds (VP_STRICT_I18N=1) so tests catch them. */
const strictI18n = process.env["VP_STRICT_I18N"] === "1";

/** CSP from BUILD.md Part 2 §1.6. Development adds only what the dev server itself needs (eval for HMR, websockets). */
function contentSecurityPolicy(isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

function securityHeaders(isDev: boolean): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(isDev) },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ];
}

/** NODE_ENV is not yet set when `next dev` loads this file, so the phase decides dev vs production. */
export default function config(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  const nextConfig: NextConfig = {
    poweredByHeader: false,
    reactStrictMode: true,
    // Build-time constants for client code, so nothing outside src/server/env.ts reads process.env.
    compiler: { define: { __VP_PRODUCTION__: !isDev, __VP_STRICT_I18N__: strictI18n } },
    headers() {
      return Promise.resolve([{ source: "/:path*", headers: securityHeaders(isDev) }]);
    },
  };
  return withNextIntl(nextConfig);
}
