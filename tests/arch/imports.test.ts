import { describe, expect, it } from "vitest";
import { importsOf, sourceFiles } from "./walk";

const SERVER_PACKAGES = [/^@ai-sdk\/(?!react$)/, /^@openrouter\//, /^@upstash\//, /^ai$/, /^server-only$/];
const SERVER_DIRS = ["src/server/", "src/app/api/"];

const isServerPath = (rel: string): boolean => SERVER_DIRS.some((d) => rel.startsWith(d));
const isServerPackage = (spec: string): boolean => SERVER_PACKAGES.some((re) => re.test(spec));

describe("import boundaries", () => {
  const files = sourceFiles("src");

  it("provider SDKs are imported only from src/server and src/app/api", () => {
    const offenders = files
      .filter((f) => !isServerPath(f.rel))
      .filter((f) => importsOf(f.text).some(isServerPackage))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("every server module starts with import \"server-only\"", () => {
    const offenders = files
      .filter((f) => f.rel.startsWith("src/server/") && !f.rel.endsWith(".test.ts"))
      .filter((f) => !/^import "server-only";/m.test(f.text))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("client code never imports from src/server", () => {
    const offenders = files
      .filter((f) => !isServerPath(f.rel))
      .filter((f) => importsOf(f.text).some((s) => /^@\/server(\/|$)/.test(s)))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("the specifier extractor handles each import form", () => {
    const text = `import a from "x";\nimport { b } from 'y';\nexport * from "z";\nimport "side";\nconst m = await import("dyn");`;
    expect(importsOf(text)).toEqual(["x", "y", "z", "side", "dyn"]);
  });

  it("server package detection excludes @ai-sdk/react", () => {
    expect(isServerPackage("@ai-sdk/react")).toBe(false);
    expect(isServerPackage("@ai-sdk/anthropic")).toBe(true);
    expect(isServerPackage("ai")).toBe(true);
    expect(isServerPackage("@upstash/redis")).toBe(true);
  });
});
