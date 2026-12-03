import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";

const DEFAULT_CHAIN = "anthropic:claude-haiku-5-5|effort=low";
const DEFAULT_FX_BASE = "https://api.frankfurter.dev";

/** Treats an unset or blank variable as undefined so the schema default applies. */
const blankToUndefined = (v: unknown): unknown => (typeof v === "string" && v.trim() === "" ? undefined : v);
const text = (fallback: string) => z.preprocess(blankToUndefined, z.string().trim().default(fallback));
const optionalText = z.preprocess(blankToUndefined, z.string().trim().optional());
const num = (fallback: number) => z.preprocess(blankToUndefined, z.coerce.number().nonnegative().default(fallback));
const bool = (fallback: boolean) =>
  z.preprocess(blankToUndefined, z.enum(["true", "false"]).default(fallback ? "true" : "false").transform((v) => v === "true"));

const schema = z.object({
  AI_CHAIN_FAST: text(DEFAULT_CHAIN),
  AI_CHAIN_EXTRACT: text(DEFAULT_CHAIN),
  AI_CHAIN_VISION: text(DEFAULT_CHAIN),
  ANTHROPIC_API_KEY: optionalText,
  OPENAI_API_KEY: optionalText,
  GOOGLE_GENERATIVE_AI_API_KEY: optionalText,
  OPENROUTER_API_KEY: optionalText,
  AWS_ACCESS_KEY_ID: optionalText,
  AWS_SECRET_ACCESS_KEY: optionalText,
  AWS_REGION: optionalText,
  AI_DAILY_USD_CAP: num(0.15),
  AI_DAILY_TOKEN_CAP: num(400_000),
  AI_DAILY_INPUT_TOKEN_CAP: num(4_000_000),
  AI_TOTAL_BUDGET_USD: num(9.5),
  AI_FIRST_TOKEN_MS: num(8000),
  AI_TOTAL_MS: num(25_000),
  AI_DISABLED: bool(false),
  BYOK_ENABLED: bool(true),
  AI_FAILOVER_DRILL: z.preprocess(blankToUndefined, z.enum(["on", "off"]).default("off")),
  UPSTASH_REDIS_REST_URL: optionalText,
  UPSTASH_REDIS_REST_TOKEN: optionalText,
  REDIS_KEY_PREFIX: text("vp:"),
  RATE_LIMIT_SALT: optionalText,
  HEALTH_TOKEN: optionalText,
  FX_PROVIDER_BASE: text(DEFAULT_FX_BASE),
  PRIVACY_CONTROLLER: text("The Village People project maintainer"),
  PRIVACY_CONTACT: text("https://github.com/nkimajie/village-people/issues"),
  VERCEL_GIT_COMMIT_SHA: text("dev"),
});

export type ServerEnv = Omit<z.infer<typeof schema>, "RATE_LIMIT_SALT"> & {
  /** Always present: the configured salt, or a random per-instance value when none is set. */
  RATE_LIMIT_SALT: string;
  /** True when RATE_LIMIT_SALT was generated for this instance. */
  RATE_LIMIT_SALT_GENERATED: boolean;
  /** True when both Upstash credentials are present. */
  REDIS_CONFIGURED: boolean;
};

export interface ParseResult {
  env: ServerEnv;
  warnings: string[];
}

/** Parses an environment record. Missing values activate documented fallbacks and never throw. Malformed values throw. */
export function parseEnv(source: Record<string, string | undefined>): ParseResult {
  const parsed = schema.parse(source);
  const warnings: string[] = [];
  const generated = parsed.RATE_LIMIT_SALT === undefined;
  if (generated) warnings.push("RATE_LIMIT_SALT is not set: using a random per-instance salt.");
  const redisConfigured = parsed.UPSTASH_REDIS_REST_URL !== undefined && parsed.UPSTASH_REDIS_REST_TOKEN !== undefined;
  if (!redisConfigured) warnings.push("Upstash Redis is not configured: using the in-memory limiter for this instance.");
  const env: ServerEnv = {
    ...parsed,
    RATE_LIMIT_SALT: parsed.RATE_LIMIT_SALT ?? randomBytes(16).toString("hex"),
    RATE_LIMIT_SALT_GENERATED: generated,
    REDIS_CONFIGURED: redisConfigured,
  };
  return { env, warnings };
}

const loaded = parseEnv(process.env);
for (const w of loaded.warnings) console.warn(`[env] ${w}`);

export const env: ServerEnv = loaded.env;
