// Verifies bundled font files cover the currency glyphs the UI needs: U+20A6 (₦), U+20AC (€), U+00A3 (£).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import fontkit from "@pdf-lib/fontkit";

export const REQUIRED_CODEPOINTS = [0x20a6, 0x20ac, 0x00a3] as const;

export function missingGlyphs(fontBytes: Uint8Array): number[] {
  const font = fontkit.create(fontBytes);
  return REQUIRED_CODEPOINTS.filter((cp) => !font.hasGlyphForCodePoint(cp));
}

export function fontFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    let names: string[];
    try {
      names = readdirSync(d);
    } catch {
      return;
    }
    for (const n of names) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ttf|otf)$/i.test(n)) out.push(p);
    }
  };
  walk(dir);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.cwd();
  const files = [...fontFiles(join(root, "vendor", "fonts")), ...fontFiles(join(root, "src", "app", "fonts"))];
  let bad = 0;
  for (const f of files) {
    const miss = missingGlyphs(new Uint8Array(readFileSync(f)));
    if (miss.length > 0) {
      bad += 1;
      process.stderr.write(`${f}: missing ${miss.map((c) => `U+${c.toString(16).toUpperCase()}`).join(", ")}\n`);
    }
  }
  if (bad > 0) process.exit(1);
  process.stdout.write(`check-glyphs: ${files.length} font file(s) ok\n`);
}
