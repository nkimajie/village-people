import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_LOCALE, hasChosenLocale, isLocale, LOCALE_COOKIE, LOCALE_INFO, LOCALES, resolveLocale } from "@/i18n/locales";
import { loadMessages } from "@/i18n/messages";

const jar = new Map<string, { value: string; opts: unknown }>();
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)?.value } : undefined),
      set: (name: string, value: string, opts: unknown) => {
        jar.set(name, { value, opts });
      },
    }),
}));

describe("locales", () => {
  it("lists exactly en, pcm and pt-PT", () => {
    expect([...LOCALES]).toEqual(["en", "pcm", "pt-PT"]);
  });

  it("maps html lang and Intl locales", () => {
    expect(LOCALE_INFO.en).toMatchObject({ htmlLang: "en", intl: "en-NG" });
    expect(LOCALE_INFO.pcm).toMatchObject({ htmlLang: "pcm", intl: "en-NG" });
    expect(LOCALE_INFO["pt-PT"]).toMatchObject({ htmlLang: "pt-PT", intl: "pt-PT" });
  });

  it("resolves a cookie value to a locale", () => {
    expect(resolveLocale("pcm")).toBe("pcm");
    expect(resolveLocale("pt-PT")).toBe("pt-PT");
  });

  it("falls back to en for unknown, missing or near-miss cookies", () => {
    for (const v of [undefined, null, "", "pt", "PT-pt", "fr", "en-US"]) expect(resolveLocale(v)).toBe(DEFAULT_LOCALE);
  });

  it("knows whether a choice was made", () => {
    expect(hasChosenLocale("en")).toBe(true);
    expect(hasChosenLocale(undefined)).toBe(false);
    expect(hasChosenLocale("pt")).toBe(false);
    expect(isLocale(42)).toBe(false);
  });

  it("loads a message object for every locale", async () => {
    for (const l of LOCALES) expect(typeof (await loadMessages(l))).toBe("object");
  });
});

describe("setLocale server action", () => {
  beforeEach(() => {
    jar.clear();
  });

  it("stores the cookie for a supported locale", async () => {
    const { setLocale } = await import("@/i18n/setLocale");
    expect(await setLocale("pcm")).toEqual({ ok: true, locale: "pcm" });
    expect(jar.get(LOCALE_COOKIE)?.value).toBe("pcm");
    expect(jar.get(LOCALE_COOKIE)?.opts).toMatchObject({ path: "/", sameSite: "lax" });
  });

  it("rejects an unsupported locale without touching the cookie", async () => {
    const { setLocale } = await import("@/i18n/setLocale");
    expect(await setLocale("fr" as never)).toEqual({ ok: false });
    expect(jar.has(LOCALE_COOKIE)).toBe(false);
  });
});

describe("request config", () => {
  it("reads the cookie and loads that locale", async () => {
    const { buildRequestConfig } = await import("@/i18n/requestConfig");
    const result = await buildRequestConfig((name) => (name === LOCALE_COOKIE ? "pt-PT" : undefined));
    expect(result.locale).toBe("pt-PT");
    expect(typeof result.messages).toBe("object");
  });

  it("uses en when the cookie is unknown or missing", async () => {
    const { buildRequestConfig } = await import("@/i18n/requestConfig");
    expect((await buildRequestConfig(() => "klingon")).locale).toBe("en");
    expect((await buildRequestConfig(() => undefined)).locale).toBe("en");
  });
});
