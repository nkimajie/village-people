import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "./env";
import { getRedis, key } from "./redis";

export interface ShallowHealth {
  ok: boolean;
  redis: "ok" | "down" | "memory";
  version: string;
}

const REDIS_TIMEOUT_MS = 1500;

const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("timeout"));
    }, ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });

/** "memory" means Redis is not configured and the in-memory limiter is in use. That is healthy by design. */
export async function checkRedis(): Promise<ShallowHealth["redis"]> {
  const redis = getRedis();
  if (redis === null) return "memory";
  try {
    await withTimeout(redis.set(key("health", "ping"), "1", { ex: 60 }), REDIS_TIMEOUT_MS);
    return "ok";
  } catch {
    return "down";
  }
}

export async function shallowHealth(): Promise<ShallowHealth> {
  const redis = await checkRedis();
  return { ok: redis !== "down", redis, version: env.VERCEL_GIT_COMMIT_SHA.slice(0, 7) };
}

/** Constant-time check of `Authorization: Bearer <HEALTH_TOKEN>`. Deep health is disabled when no token is set. */
export function isDeepAuthorised(authorization: string | null): boolean {
  const token = env.HEALTH_TOKEN;
  if (token === undefined || authorization === null) return false;
  const supplied = Buffer.from(authorization.replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(token);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
