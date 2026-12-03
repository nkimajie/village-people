import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isDeepAuthorised, shallowHealth } from "@/server/health";
import { createLimiter, identify } from "@/server/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 10;
export const dynamic = "force-dynamic";

const query = z.strictObject({ deep: z.literal("1").optional() });
const limiter = createLimiter({ name: "health", limit: 60, windowSeconds: 3600 });

export async function GET(req: Request): Promise<NextResponse> {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_request", issues: parsed.error.issues }, { status: 400 });
  }
  const rl = await limiter.check(identify(req.headers));
  if (!rl.success) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });
  }
  if (parsed.data.deep === "1" && !isDeepAuthorised(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const health = await shallowHealth();
  return NextResponse.json(health, { status: health.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
