// Message-file auditor: key parity, ICU slot parity, pt-PT deny list, digits in spirit lines, _meta keys.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export type Messages = Record<string, unknown>;
export type LocaleId = "en" | "pcm" | "pt-PT";
export const LOCALE_IDS: readonly LocaleId[] = ["en", "pcm", "pt-PT"] as const;

export const PT_BRAZILIAN_DENY = ["tela", "celular", "arquivo", "você", "cadastro", "ônibus"] as const;

/** Keys whose fixed per-currency reference copy may contain digits (Part 1 §3.2). */
export const SPIRIT_DIGIT_ALLOWLIST: readonly string[] = [
  "spirits.kobo-termites.line.NGN",
  "spirits.bush-baby.line.NGN",
  "spirits.bush-baby.line.EUR",
];

export interface Issue {
  rule: "parity" | "slots" | "brazilianism" | "spirit-digits" | "meta";
  locale?: LocaleId;
  key: string;
  detail: string;
}

export function flatten(obj: Messages, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix === "" ? k : `${prefix}.${k}`;
    if (typeof v === "string") out.set(key, v);
    else if (v !== null && typeof v === "object") {
      for (const [ck, cv] of flatten(v as Messages, key)) out.set(ck, cv);
    } else out.set(key, String(v));
  }
  return out;
}

/** Returns the set of top-level argument names in an ICU message, including those inside plural/select branches. */
export function icuSlots(message: string): string[] {
  const names = new Set<string>();
  const walk = (text: string): void => {
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === "'" && text[i + 1] === "{") {
        // ICU quoted literal: skip the quoted brace
        i += 2;
        continue;
      }
      if (ch !== "{") {
        i += 1;
        continue;
      }
      let depth = 1;
      let j = i + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === "{") depth += 1;
        else if (text[j] === "}") depth -= 1;
        j += 1;
      }
      const inner = text.slice(i + 1, j - 1);
      const name = /^\s*([A-Za-z0-9_.-]+)\s*(?:,|$)/.exec(inner)?.[1];
      if (name !== undefined) names.add(name);
      const comma = inner.indexOf(",");
      if (comma !== -1) {
        const rest = inner.slice(comma + 1);
        const kind = /^\s*(plural|select|selectordinal)\s*,/.exec(rest);
        if (kind !== null) {
          const branches = rest.slice(kind[0].length);
          for (const m of branches.matchAll(/\{((?:[^{}]|\{[^{}]*\})*)\}/g)) walk(m[1] ?? "");
        }
      }
      i = j;
    }
  };
  walk(message);
  return [...names].sort();
}

const stripSlots = (message: string): string => {
  let out = "";
  let depth = 0;
  for (const ch of message) {
    if (ch === "{") depth += 1;
    else if (ch === "}") depth = Math.max(0, depth - 1);
    else if (depth === 0) out += ch;
  }
  return out;
};

export interface AuditInput {
  en: Messages;
  pcm: Messages;
  "pt-PT": Messages;
  meta: Messages;
}

export function auditMessages(input: AuditInput): Issue[] {
  const issues: Issue[] = [];
  const flat = {
    en: flatten(input.en),
    pcm: flatten(input.pcm),
    "pt-PT": flatten(input["pt-PT"]),
  } as const;
  const enKeys = new Set(flat.en.keys());

  for (const locale of LOCALE_IDS) {
    if (locale === "en") continue;
    const keys = new Set(flat[locale].keys());
    for (const k of enKeys) if (!keys.has(k)) issues.push({ rule: "parity", locale, key: k, detail: "missing in locale" });
    for (const k of keys) if (!enKeys.has(k)) issues.push({ rule: "parity", locale, key: k, detail: "extra key not in en" });
    for (const [k, v] of flat[locale]) {
      const base = flat.en.get(k);
      if (base === undefined) continue;
      const a = icuSlots(base).join("|");
      const b = icuSlots(v).join("|");
      if (a !== b) issues.push({ rule: "slots", locale, key: k, detail: `slots en=[${a}] ${locale}=[${b}]` });
    }
  }

  for (const [k, v] of flat["pt-PT"]) {
    const text = stripSlots(v);
    for (const word of PT_BRAZILIAN_DENY) {
      const re = new RegExp(`(?<![\\p{L}])${word}(?![\\p{L}])`, "iu");
      if (re.test(text)) issues.push({ rule: "brazilianism", locale: "pt-PT", key: k, detail: `contains "${word}"` });
    }
  }

  for (const locale of LOCALE_IDS) {
    for (const [k, v] of flat[locale]) {
      if (!/^spirits\.[^.]+\.line(\.|$)/.test(k)) continue;
      if (SPIRIT_DIGIT_ALLOWLIST.includes(k)) continue;
      if (/\d/.test(stripSlots(v))) issues.push({ rule: "spirit-digits", locale, key: k, detail: "digit outside a {slot}" });
    }
  }

  for (const [k, v] of Object.entries(input.meta)) {
    if (!enKeys.has(k)) issues.push({ rule: "meta", key: k, detail: "_meta key does not exist in en.json" });
    const entry = v as { needsNativeReview?: unknown; note?: unknown } | null;
    if (entry === null || typeof entry !== "object" || typeof entry.needsNativeReview !== "boolean" || typeof entry.note !== "string") {
      issues.push({ rule: "meta", key: k, detail: "_meta entry needs { needsNativeReview: boolean, note: string }" });
    }
  }
  return issues;
}

export function loadMessages(root: string): AuditInput {
  const read = (name: string): Messages => {
    const p = join(root, "messages", `${name}.json`);
    return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Messages) : {};
  };
  return { en: read("en"), pcm: read("pcm"), "pt-PT": read("pt-PT"), meta: read("_meta") };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const issues = auditMessages(loadMessages(process.cwd()));
  if (issues.length > 0) {
    for (const i of issues) process.stderr.write(`[${i.rule}] ${i.locale ?? "-"} ${i.key}: ${i.detail}\n`);
    process.stderr.write(`check-i18n: ${issues.length} issue(s)\n`);
    process.exit(1);
  }
  process.stdout.write("check-i18n: ok\n");
}
