import { expect, test } from "@playwright/test";

const EXPECTED_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

test("security headers are on every response", async ({ request }) => {
  for (const path of ["/", "/does-not-exist"]) {
    const res = await request.get(path);
    const h = res.headers();
    expect(h["content-security-policy"], path).toBe(EXPECTED_CSP);
    expect(h["referrer-policy"]).toBe("no-referrer");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=(), payment=()");
    expect(h["cross-origin-opener-policy"]).toBe("same-origin");
    expect(h["strict-transport-security"]).toBe("max-age=63072000; includeSubDomains; preload");
    expect(h["x-powered-by"]).toBeUndefined();
  }
});
