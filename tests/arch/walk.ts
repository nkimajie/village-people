import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

export interface SourceFile {
  /** Repo-relative path with forward slashes. */
  rel: string;
  text: string;
}

const ROOT = process.cwd();

export function sourceFiles(dir: string, pattern = /\.(ts|tsx|mjs|js)$/): SourceFile[] {
  const out: SourceFile[] = [];
  const walk = (d: string): void => {
    let names: string[];
    try {
      names = readdirSync(d);
    } catch {
      return;
    }
    for (const n of names) {
      if (n === "node_modules" || n === ".next") continue;
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (pattern.test(n)) out.push({ rel: relative(ROOT, p).split(sep).join("/"), text: readFileSync(p, "utf8") });
    }
  };
  walk(join(ROOT, dir));
  return out;
}

/** Module specifiers imported by a file (static imports, re-exports and dynamic imports). */
export function importsOf(text: string): string[] {
  const specs: string[] = [];
  const re = /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const m of text.matchAll(re)) specs.push(m[1] ?? m[2] ?? m[3] ?? "");
  return specs;
}
