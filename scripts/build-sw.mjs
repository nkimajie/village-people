// Writes public/sw.js from src/sw/sw.template.js with the build's git sha as SW_VERSION. `--clean` removes the generated file (used by dev).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export function renderSw(template, version) {
  if (!template.includes("__SW_VERSION__")) throw new Error("service worker template has no __SW_VERSION__ token");
  return template.replace("__SW_VERSION__", version);
}

export function resolveVersion(env, gitSha) {
  const v = env.VERCEL_GIT_COMMIT_SHA ?? gitSha;
  return (v ?? "dev").slice(0, 12);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.cwd();
  const out = join(root, "public", "sw.js");
  if (process.argv.includes("--clean")) {
    if (existsSync(out)) rmSync(out);
  } else {
    let sha;
    try {
      sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    } catch {
      sha = undefined;
    }
    const version = resolveVersion(process.env, sha);
    writeFileSync(out, renderSw(readFileSync(join(root, "scripts", "sw.template.js"), "utf8"), version));
    process.stdout.write(`build-sw: public/sw.js written (version ${version})\n`);
  }
}
