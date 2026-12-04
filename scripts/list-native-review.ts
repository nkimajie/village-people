// Prints every message flagged needsNativeReview, grouped by locale.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

interface MetaEntry {
  needsNativeReview: boolean;
  note: string;
  locales?: string[];
}

export function groupByLocale(meta: Record<string, MetaEntry>): Map<string, { key: string; note: string }[]> {
  const groups = new Map<string, { key: string; note: string }[]>();
  for (const [key, entry] of Object.entries(meta)) {
    if (!entry.needsNativeReview) continue;
    for (const locale of entry.locales ?? ["all"]) {
      const list = groups.get(locale) ?? [];
      list.push({ key, note: entry.note });
      groups.set(locale, list);
    }
  }
  for (const list of groups.values()) list.sort((a, b) => a.key.localeCompare(b.key));
  return new Map([...groups.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const meta = JSON.parse(readFileSync(join(process.cwd(), "messages", "_meta.json"), "utf8")) as Record<string, MetaEntry>;
  const groups = groupByLocale(meta);
  for (const [locale, items] of groups) {
    process.stdout.write(`\n## ${locale} (${items.length})\n`);
    for (const i of items) process.stdout.write(`- ${i.key}: ${i.note}\n`);
  }
  const total = [...groups.values()].reduce((n, l) => n + l.length, 0);
  process.stdout.write(`\nNative review pending: ${total} item(s)\n`);
}
