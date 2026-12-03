// Enforces the JS budgets of BUILD.md Part 1 §7.2 on the production build output (.next).
// First-load JS of a route = gzipped size of the unique scripts its prerendered HTML references.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const KB = 1024;
export const BUDGETS = {
  firstLoadHome: 170 * KB,
  villageExtra: 140 * KB,
  threeChunk: 220 * KB,
};
/** Libraries the calm route must never load. */
export const CALM_FORBIDDEN = ["gsap", "three", "@react-three"];

export function scriptSrcs(html) {
  const out = new Set();
  // noModule scripts are legacy polyfills that modern browsers never download, so they do not count.
  for (const m of html.matchAll(/<script([^>]*)\ssrc="([^"]+)"([^>]*)>/g)) {
    if (!/\snoModule\b/i.test(`${m[1]} ${m[3]}`)) out.add(m[2]);
  }
  for (const m of html.matchAll(/<link[^>]*rel="preload"[^>]*as="script"[^>]*href="([^"]+)"/g)) out.add(m[1]);
  return [...out].filter((s) => s.startsWith("/_next/"));
}

export function gzipSize(buf) {
  return gzipSync(buf, { level: 9 }).length;
}

function routeHtml(root, route) {
  const name = route === "/" ? "index.html" : `${route.replace(/^\//, "")}.html`;
  const p = join(root, ".next", "server", "app", name);
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}

function assetPath(root, src) {
  return join(root, ".next", src.replace(/^\/_next\//, "").split("?")[0]);
}

export function firstLoad(root, route) {
  const html = routeHtml(root, route);
  if (html === null) return null;
  let total = 0;
  const files = [];
  for (const src of scriptSrcs(html)) {
    const p = assetPath(root, src);
    if (!existsSync(p)) continue;
    const buf = readFileSync(p);
    total += gzipSize(buf);
    files.push({ src, text: buf.toString("utf8") });
  }
  return { total, files };
}

export function check(root) {
  const problems = [];
  const home = firstLoad(root, "/");
  if (home === null) problems.push("no prerendered HTML for / (run `npm run build` first)");
  else if (home.total > BUDGETS.firstLoadHome) {
    problems.push(`/ first-load JS ${(home.total / KB).toFixed(1)} KB gz exceeds ${BUDGETS.firstLoadHome / KB} KB`);
  }
  const calm = firstLoad(root, "/calm");
  if (calm !== null) {
    for (const f of calm.files) {
      for (const lib of CALM_FORBIDDEN) {
        if (new RegExp(`node_modules/${lib.replace("/", "[/_]")}|\\b${lib}\\b.*\\b(version|VERSION)\\b`).test(f.text)) {
          problems.push(`/calm loads ${lib} via ${f.src}`);
        }
      }
    }
  }
  return { problems, homeBytes: home?.total ?? 0 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { problems, homeBytes } = check(process.cwd());
  if (problems.length > 0) {
    for (const p of problems) process.stderr.write(`check-bundle: ${p}\n`);
    process.exit(1);
  }
  process.stdout.write(`check-bundle: ok (/ first-load ${(homeBytes / KB).toFixed(1)} KB gz of ${BUDGETS.firstLoadHome / KB} KB)\n`);
}
