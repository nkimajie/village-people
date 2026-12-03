import { defineConfig, devices } from "@playwright/test";

// Live smoke test. The target comes from `--url <live url>` (forwarded by the npm script) or SMOKE_URL.
function urlFromArgs(): string | undefined {
  const i = process.argv.indexOf("--url");
  return i !== -1 ? process.argv[i + 1] : undefined;
}

const target = urlFromArgs() ?? process.env["SMOKE_URL"];
if (target === undefined || target === "") {
  throw new Error("Set SMOKE_URL or pass --url <live url> to run the smoke tests.");
}

export default defineConfig({
  testDir: "tests/smoke",
  retries: 1,
  reporter: "list",
  use: { baseURL: target, trace: "retain-on-failure" },
  projects: [{ name: "live-mobile", use: { ...devices["Pixel 7"] } }],
});
