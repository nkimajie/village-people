import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { BUDGETS, check, gzipSize, scriptSrcs } from "../../../scripts/check-bundle.mjs";

function build(files: Record<string, string | Buffer>): string {
  const root = mkdtempSync(join(tmpdir(), "bundle-"));
  for (const [rel, body] of Object.entries(files)) {
    const p = join(root, ".next", rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, body);
  }
  return root;
}

const html = (...srcs: string[]): string => `<html>${srcs.map((s) => `<script src="${s}" async=""></script>`).join("")}</html>`;

describe("check-bundle", () => {
  it("extracts only /_next scripts", () => {
    expect(scriptSrcs(html("/_next/static/chunks/a.js", "https://cdn.example/x.js"))).toEqual(["/_next/static/chunks/a.js"]);
  });

  it("passes a small home page", () => {
    const root = build({
      "server/app/index.html": html("/_next/static/chunks/a.js"),
      "static/chunks/a.js": "console.log('hi');",
    });
    expect(check(root).problems).toEqual([]);
  });

  it("fails when first-load JS is over budget", () => {
    const big = randomBytes(BUDGETS.firstLoadHome + 50_000);
    expect(gzipSize(big)).toBeGreaterThan(BUDGETS.firstLoadHome);
    const root = build({
      "server/app/index.html": html("/_next/static/chunks/big.js"),
      "static/chunks/big.js": big,
    });
    expect(check(root).problems.join()).toContain("exceeds 170 KB");
  });

  it("fails when the build output is missing", () => {
    expect(check(mkdtempSync(join(tmpdir(), "empty-"))).problems.join()).toContain("run `npm run build`");
  });

  it("fails when the calm route loads gsap", () => {
    const root = build({
      "server/app/index.html": html("/_next/static/chunks/a.js"),
      "static/chunks/a.js": "x",
      "server/app/calm.html": html("/_next/static/chunks/c.js"),
      "static/chunks/c.js": "/* node_modules/gsap/dist/gsap.js */",
    });
    expect(check(root).problems.join()).toContain("/calm loads gsap");
  });
});

describe("check-bundle legacy scripts", () => {
  it("ignores noModule polyfills", () => {
    const tag = '<script src="/_next/static/chunks/poly.js" noModule=""></script><script src="/_next/static/chunks/a.js" async=""></script>';
    expect(scriptSrcs(tag)).toEqual(["/_next/static/chunks/a.js"]);
  });
});
