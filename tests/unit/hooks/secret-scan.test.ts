import { execFileSync, spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { extractFromPayload, scanContent, scanPath } from "../../../scripts/hooks/secret-scan.mjs";

// Every secret-looking value is built at runtime so the repository never contains one.
const j = (...p: string[]): string => p.join("");
const rules = (path: string, text: string): string[] => scanContent(path, text).map((f) => f.rule);
const filler = (n: number, ch = "a"): string => ch.repeat(n);

describe("secret-scan content rules", () => {
  it.each([
    ["anthropic-key", j("sk-", "ant-", filler(24))],
    ["openrouter-key", j("sk-", "or-", filler(24))],
    ["openai-key", j("sk-", "proj-", filler(40))],
    ["aws-access-key", j("AK", "IA", "ABCDEFGHIJKLMNOP")],
    ["aws-session-key", j("AS", "IA", "ABCDEFGHIJKLMNOP")],
    ["google-api-key", j("AI", "za", filler(35))],
    ["github-token", j("gh", "p_", filler(36))],
    ["github-pat", j("github", "_pat_", filler(70))],
    ["private-key", j("-----BEGIN ", "RSA PRIVATE", " KEY-----")],
    ["next-public-secret", j("NEXT_PUBLIC", "_API_KEY=1")],
    ["env-secret-line", j("ANTHROPIC", "_API_KEY=abc123")],
    ["env-secret-line", j("UPSTASH_REDIS_REST", "_TOKEN=abc")],
    ["env-secret-line", j("AWS_SECRET_ACCESS", "_KEY=abc")],
  ])("flags %s", (rule, text) => {
    expect(rules("src/a.ts", text)).toContain(rule);
  });

  it("does not flag empty env example lines or ordinary code", () => {
    expect(rules(".env.example", j("ANTHROPIC", "_API_KEY="))).toEqual([]);
    expect(rules("src/a.ts", "const skeleton = 'sk-short';")).toEqual([]);
  });

  it("never echoes the matched value", () => {
    const secret = j("sk-", "ant-", filler(24));
    const out = JSON.stringify(scanContent("src/a.ts", secret));
    expect(out).not.toContain(secret);
  });

  it("flags a 10-digit account number next to a Nigerian bank unless the file is a labelled specimen", () => {
    const line = "GTBank account 0123456789";
    expect(rules("src/a.ts", line)).toContain("account-number-near-bank");
    expect(rules("tests/fixtures/specimens/a.txt", `SYNTHETIC SPECIMEN\n${line}`)).toEqual([]);
    expect(rules("src/a.ts", "GTBank account 12345")).toEqual([]);
  });

  it("allows labelled fixtures under tests/unit/hooks/fixtures only", () => {
    const text = `// secret-scan:allow-fixture\n${j("ANTHROPIC", "_API_KEY=abc123")}`;
    expect(rules("tests/unit/hooks/fixtures/x.txt", text)).toEqual([]);
    expect(rules("src/x.txt", text)).toContain("env-secret-line");
    expect(rules("tests/unit/hooks/fixtures/x.txt", j("ANTHROPIC", "_API_KEY=abc123"))).toContain("env-secret-line");
  });
});

describe("secret-scan path rules", () => {
  it.each([".env", ".env.local", ".env.production", "config/.env.test"])("blocks %s", (p) => {
    expect(scanPath(p).map((f) => f.rule)).toContain("env-file");
  });

  it("allows .env.example", () => {
    expect(scanPath(".env.example")).toEqual([]);
  });

  it("blocks statement-like files outside the allowed folders", () => {
    expect(scanPath("src/data/a.pdf").map((f) => f.rule)).toContain("statement-file-type");
    expect(scanPath("notes/b.xlsx").map((f) => f.rule)).toContain("statement-file-type");
    expect(scanPath("notes/c.csv").map((f) => f.rule)).toContain("statement-file-type");
    expect(scanPath("notes/Bank-Statement.txt").map((f) => f.rule)).toContain("statement-file-name");
  });

  it("allows specimens, demo data and vendored files", () => {
    expect(scanPath("tests/fixtures/specimens/gtbank.pdf")).toEqual([]);
    expect(scanPath("public/demo/demo.csv")).toEqual([]);
    expect(scanPath("vendor/xlsx-0.20.3.tgz")).toEqual([]);
    expect(scanPath("tests/fixtures/specimens/statement-1.txt")).toEqual([]);
  });
});

describe("secret-scan payload extraction", () => {
  it("collects path and content fields at any depth", () => {
    const items = extractFromPayload(JSON.stringify({ tool_input: { path: "src/a.ts", text: "hello", other: "ignored" } }));
    expect(items).toContainEqual({ path: "src/a.ts", text: null });
    expect(items).toContainEqual({ path: "src/a.ts", text: "hello" });
    expect(items.some((i) => i.text === "ignored")).toBe(false);
  });

  it("reads newStr and new_str", () => {
    const items = extractFromPayload(JSON.stringify({ path: "a", newStr: "x", nested: [{ new_str: "y" }] }));
    expect(items.map((i) => i.text).filter(Boolean)).toEqual(["x", "y"]);
  });

  it("returns nothing for empty or unparseable input", () => {
    expect(extractFromPayload("")).toEqual([]);
    expect(extractFromPayload("{nope")).toEqual([]);
  });
});

describe("secret-scan CLI", () => {
  const run = (args: string[], input: string) =>
    spawnSync("node", ["scripts/hooks/secret-scan.mjs", ...args], { input, encoding: "utf8" });

  it("exits 2 on --stdin with a secret and names the rule without the value", () => {
    const secret = j("sk-", "ant-", filler(24));
    const res = run(["--stdin"], JSON.stringify({ path: "src/a.ts", content: secret }));
    expect(res.status).toBe(2);
    expect(res.stderr).toContain("anthropic-key");
    expect(res.stderr).not.toContain(secret);
  });

  it("exits 0 on --stdin with clean content and with empty stdin", () => {
    expect(run(["--stdin"], JSON.stringify({ path: "src/a.ts", content: "const a = 1;" })).status).toBe(0);
    expect(run(["--stdin"], "").status).toBe(0);
  });

  it("exits 2 when the target path is a .env file", () => {
    expect(run(["--stdin"], JSON.stringify({ path: ".env.local", content: "A=1" })).status).toBe(2);
  });

  it("--stdin-text exits 1 on a secret", () => {
    expect(run(["--stdin-text"], j("AK", "IA", "ABCDEFGHIJKLMNOP")).status).toBe(1);
  });

  it("--all passes on the repository", () => {
    const out = execFileSync("node", ["scripts/hooks/secret-scan.mjs", "--all"], { encoding: "utf8" });
    expect(out).toBe("");
  });
});
