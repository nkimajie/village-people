import "server-only";
import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { env } from "./env";
import { getRedis, key } from "./redis";

export interface LimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  /** Epoch milliseconds when the oldest counted hit leaves the window. */
  reset: number;
}

export interface Limiter {
  check(identifier: string): Promise<LimitResult>;
}

export interface LimiterOptions {
  name: string;
  limit: number;
  windowSeconds: number;
}

/** `sha256(ip + salt)` truncated to 16 hex characters. The IP itself is never stored. */
export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(ip + salt).digest("hex").slice(0, 16);
}

/** In-memory sliding-window limiter used when Redis is not configured. One instance per server process. */
export function createMemoryLimiter(opts: LimiterOptions, now: () => number = Date.now): Limiter {
  const windowMs = opts.windowSeconds * 1000;
  const hits = new Map<string, number[]>();
  return {
    check(identifier) {
      const t = now();
      const recent = (hits.get(identifier) ?? []).filter((h) => h > t - windowMs);
      if (recent.length >= opts.limit) {
        hits.set(identifier, recent);
        return Promise.resolve({
          success: false,
          limit: opts.limit,
          remaining: 0,
          reset: (recent[0] ?? t) + windowMs,
        });
      }
      recent.push(t);
      hits.set(identifier, recent);
      return Promise.resolve({
        success: true,
        limit: opts.limit,
        remaining: opts.limit - recent.length,
        reset: (recent[0] ?? t) + windowMs,
      });
    },
  };
}

function createUpstashLimiter(opts: LimiterOptions): Limiter | null {
  const redis = getRedis();
  if (redis === null) return null;
  const rl = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(opts.limit, `${opts.windowSeconds} s`),
    prefix: key("ratelimit", opts.name),
  });
  return {
    async check(identifier) {
      const r = await rl.limit(identifier);
      return { success: r.success, limit: r.limit, remaining: r.remaining, reset: r.reset };
    },
  };
}

/** Limiter factory: Upstash sliding window when configured, otherwise the in-memory fallback. */
export function createLimiter(opts: LimiterOptions): Limiter {
  const upstash = createUpstashLimiter(opts);
  if (upstash !== null) return upstash;
  return createMemoryLimiter(opts);
}

/** Extracts the caller IP from proxy headers and returns the stored identifier. */
export function identify(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded !== undefined && forwarded !== "" ? forwarded : (headers.get("x-real-ip") ?? "unknown");
  return hashIp(ip, env.RATE_LIMIT_SALT);
}
