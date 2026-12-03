import { describe, expect, it } from "vitest";
import { sourceFiles } from "./walk";

const SECRET_NAME = /NEXT_PUBLIC_[A-Z0-9_]*(KEY|TOKEN|SECRET|PASSWORD)/;
const ENV_ACCESS = /process\.env/;
const ALLOWED_ENV_ACCESS = new Set(["src/server/env.ts", "next.config.ts"]);

describe("environment rules", () => {
  const repoFiles = [
    ...sourceFiles("src"),
    ...sourceFiles("scripts"),
    ...sourceFiles("mcp"),
    ...sourceFiles("tests/e2e"),
  ];

  it("no NEXT_PUBLIC_ variable name contains KEY, TOKEN, SECRET or PASSWORD", () => {
    const offenders = repoFiles.filter((f) => SECRET_NAME.test(f.text)).map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("process.env is read only in src/server/env.ts and next.config.ts", () => {
    const offenders = sourceFiles("src")
      .filter((f) => ENV_ACCESS.test(f.text))
      .filter((f) => !ALLOWED_ENV_ACCESS.has(f.rel))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("the secret-name detector flags unsafe names only", () => {
    expect(SECRET_NAME.test(["NEXT_PUBLIC", "_API_KEY"].join(""))).toBe(true);
    expect(SECRET_NAME.test(["NEXT_PUBLIC", "_SITE_URL"].join(""))).toBe(false);
  });
});
