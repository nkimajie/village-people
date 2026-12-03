import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderSw, resolveVersion } from "../../../scripts/build-sw.mjs";

const template = readFileSync("scripts/sw.template.js", "utf8");

describe("service worker build", () => {
  it("injects the version", () => {
    const out = renderSw(template, "abc123");
    expect(out).toContain('const SW_VERSION = "abc123";');
    expect(out).not.toContain("__SW_VERSION__");
  });

  it("refuses a template without the token", () => {
    expect(() => renderSw("const x = 1;", "v")).toThrow();
  });

  it("prefers the Vercel sha, then git, then dev, truncated to 12", () => {
    expect(resolveVersion({ VERCEL_GIT_COMMIT_SHA: "0123456789abcdef" }, "ffffffffffff")).toBe("0123456789ab");
    expect(resolveVersion({}, "fedcba9876543210")).toBe("fedcba987654");
    expect(resolveVersion({}, undefined)).toBe("dev");
  });

  it("never touches /api/ and never caches non-GET", () => {
    expect(template).toContain('url.pathname.startsWith("/api/")');
    expect(template).toContain('request.method !== "GET"');
  });

  it("deletes old caches on activate", () => {
    expect(template).toContain("caches.delete(n)");
  });

  it("precaches the shell routes from the spec", () => {
    for (const r of ["/offering", "/village", "/calm", "/settings", "/pdfjs/pdf.worker.min.mjs"]) expect(template).toContain(`"${r}"`);
  });
});
