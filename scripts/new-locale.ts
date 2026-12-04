// Creates messages/<code>.json from en.json and flags every key for native review. Proves that a new language is one file plus one entry in src/i18n/locales.ts.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { flatten, type Messages } from "./check-i18n";

interface MetaEntry {
  needsNativeReview: boolean;
  note: string;
  locales?: string[];
}

export function addLocaleToMeta(meta: Record<string, MetaEntry>, en: Messages, code: string): Record<string, MetaEntry> {
  const out: Record<string, MetaEntry> = { ...meta };
  for (const key of flatten(en).keys()) {
    const prev = out[key];
    const locales = [...new Set([...(prev?.locales ?? []), code])];
    out[key] = { needsNativeReview: true, note: prev?.note ?? `Translate from English into ${code}.`, locales };
  }
  return out;
}

export function isValidCode(code: string): boolean {
  return /^[a-z]{2,3}(-[A-Z]{2})?$/.test(code);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = process.argv[2] ?? "";
  if (!isValidCode(code)) {
    process.stderr.write("usage: tsx scripts/new-locale.ts <code>   e.g. yo, ig, ha, fr, pt-BR\n");
    process.exit(64);
  }
  const root = process.cwd();
  const target = join(root, "messages", `${code}.json`);
  if (existsSync(target)) {
    process.stderr.write(`new-locale: ${target} already exists\n`);
    process.exit(1);
  }
  const en = JSON.parse(readFileSync(join(root, "messages", "en.json"), "utf8")) as Messages;
  const metaPath = join(root, "messages", "_meta.json");
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as Record<string, MetaEntry>;
  writeFileSync(target, `${JSON.stringify(en, null, 2)}\n`);
  writeFileSync(metaPath, `${JSON.stringify(addLocaleToMeta(meta, en, code), null, 2)}\n`);
  process.stdout.write(
    `new-locale: wrote messages/${code}.json and flagged every key. Now add "${code}" to LOCALES and LOCALE_INFO in src/i18n/locales.ts, a case in src/i18n/messages.ts, and the id in scripts/check-i18n.ts.\n`,
  );
}
