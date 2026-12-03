// Copies the pdf.js worker, cMaps and standard fonts into public/pdfjs/ (git-ignored).
import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "node_modules", "pdfjs-dist");
const target = join(root, "public", "pdfjs");

if (!existsSync(pkgDir)) {
  process.stdout.write("copy-pdfjs: pdfjs-dist not installed yet, skipping\n");
  process.exit(0);
}
const version = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8")).version;
mkdirSync(target, { recursive: true });
const jobs = [
  [join(pkgDir, "build", "pdf.worker.min.mjs"), join(target, "pdf.worker.min.mjs")],
  [join(pkgDir, "cmaps"), join(target, "cmaps")],
  [join(pkgDir, "standard_fonts"), join(target, "standard_fonts")],
];
for (const [from, to] of jobs) {
  if (!existsSync(from)) throw new Error(`copy-pdfjs: missing ${from} in pdfjs-dist ${version}`);
  cpSync(from, to, { recursive: true });
}
process.stdout.write(`copy-pdfjs: pdfjs-dist ${version} assets copied to public/pdfjs\n`);
