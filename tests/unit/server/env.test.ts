import { describe, expect, it } from "vitest";
import { parseEnv } from "@/server/env";

describe("parseEnv", () => {
  it("builds with an empty environment and applies every documented default", () => {
    const { env, warnings } = parseEnv({});
    expect(env.AI_CHAIN_FAST).toBe("anthropic:claude-haiku-5-5|effort=low");
    expect(env.AI_CHAIN_EXTRACT).toBe("anthropic:claude-haiku-5-5|effort=low");
    expect(env.AI_CHAIN_VISION).toBe("anthropic:claude-haiku-5-5|effort=low");
    expect(env.AI_DAILY_USD_CAP).toBe(0.15);
    expect(env.AI_DAILY_TOKEN_CAP).toBe(400_000);
    expect(env.AI_DAILY_INPUT_TOKEN_CAP).toBe(4_000_000);
    expect(env.AI_TOTAL_BUDGET_USD).toBe(9.5);
    expect(env.AI_FIRST_TOKEN_MS).toBe(8000);
    expect(env.AI_TOTAL_MS).toBe(25_000);
    expect(env.AI_DISABLED).toBe(false);
    expect(env.BYOK_ENABLED).toBe(true);
    expect(env.AI_FAILOVER_DRILL).toBe("off");
    expect(env.REDIS_KEY_PREFIX).toBe("vp:");
    expect(env.FX_PROVIDER_BASE).toBe("https://api.frankfurter.dev");
    expect(env.REDIS_CONFIGURED).toBe(false);
    expect(warnings).toHaveLength(2);
  });

  it("generates a distinct salt per parse when none is set", () => {
    const a = parseEnv({}).env;
    const b = parseEnv({}).env;
    expect(a.RATE_LIMIT_SALT).toHaveLength(32);
    expect(a.RATE_LIMIT_SALT).not.toBe(b.RATE_LIMIT_SALT);
    expect(a.RATE_LIMIT_SALT_GENERATED).toBe(true);
  });

  it("uses a configured salt and Redis credentials without warnings", () => {
    const { env, warnings } = parseEnv({
      RATE_LIMIT_SALT: "abc",
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "t",
    });
    expect(env.RATE_LIMIT_SALT).toBe("abc");
    expect(env.REDIS_CONFIGURED).toBe(true);
    expect(warnings).toEqual([]);
  });

  it("requires both Redis variables", () => {
    expect(parseEnv({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io" }).env.REDIS_CONFIGURED).toBe(false);
  });

  it("treats blank values as unset", () => {
    expect(parseEnv({ AI_DAILY_USD_CAP: "  ", ANTHROPIC_API_KEY: "" }).env.AI_DAILY_USD_CAP).toBe(0.15);
    expect(parseEnv({ ANTHROPIC_API_KEY: "" }).env.ANTHROPIC_API_KEY).toBeUndefined();
  });

  it("keeps an explicit zero cap (preview deployments)", () => {
    expect(parseEnv({ AI_DAILY_USD_CAP: "0", AI_TOTAL_BUDGET_USD: "0" }).env.AI_TOTAL_BUDGET_USD).toBe(0);
  });

  it("parses booleans and the drill switch", () => {
    const { env } = parseEnv({ AI_DISABLED: "true", BYOK_ENABLED: "false", AI_FAILOVER_DRILL: "on" });
    expect(env.AI_DISABLED).toBe(true);
    expect(env.BYOK_ENABLED).toBe(false);
    expect(env.AI_FAILOVER_DRILL).toBe("on");
  });

  it("rejects malformed values", () => {
    expect(() => parseEnv({ AI_DAILY_USD_CAP: "lots" })).toThrow();
    expect(() => parseEnv({ AI_DISABLED: "yes" })).toThrow();
    expect(() => parseEnv({ AI_FAILOVER_DRILL: "maybe" })).toThrow();
    expect(() => parseEnv({ AI_DAILY_USD_CAP: "-1" })).toThrow();
  });
});
