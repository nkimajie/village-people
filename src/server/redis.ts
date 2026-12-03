import "server-only";
import { Redis } from "@upstash/redis";
import { env } from "./env";

let client: Redis | null | undefined;

/** The shared Upstash client, or null when credentials are missing (callers fall back to memory). */
export function getRedis(): Redis | null {
  if (client !== undefined) return client;
  client =
    env.UPSTASH_REDIS_REST_URL !== undefined && env.UPSTASH_REDIS_REST_TOKEN !== undefined
      ? new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN })
      : null;
  return client;
}

/** Prefixes a key with REDIS_KEY_PREFIX (`vp:` in production, `pv:` for previews). */
export function key(...parts: string[]): string {
  return `${env.REDIS_KEY_PREFIX}${parts.join(":")}`;
}
