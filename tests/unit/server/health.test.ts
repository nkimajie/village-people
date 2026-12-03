import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { isDeepAuthorised, shallowHealth } from "@/server/health";

const req = (path: string, headers: Record<string, string> = {}): Request =>
  new Request(`http://localhost${path}`, { headers: { "x-forwarded-for": "192.0.2.1", ...headers } });

describe("health", () => {
  it("reports memory mode as ok when Redis is not configured", async () => {
    const h = await shallowHealth();
    expect(h.ok).toBe(true);
    expect(h.redis).toBe("memory");
    expect(h.version).toBe("dev");
  });

  it("GET /api/health returns the shallow shape", async () => {
    const res = await GET(req("/api/health"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, redis: "memory", version: "dev" });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("rejects unknown query keys with 400", async () => {
    const res = await GET(req("/api/health?x=1"));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("bad_request");
  });

  it("rejects deep=0 and deep=2", async () => {
    expect((await GET(req("/api/health?deep=0"))).status).toBe(400);
    expect((await GET(req("/api/health?deep=2"))).status).toBe(400);
  });

  it("deep mode is unauthorised without a configured token", async () => {
    expect((await GET(req("/api/health?deep=1", { authorization: "Bearer anything" }))).status).toBe(401);
    expect((await GET(req("/api/health?deep=1"))).status).toBe(401);
  });

  it("isDeepAuthorised is false when HEALTH_TOKEN is unset", () => {
    expect(isDeepAuthorised("Bearer x")).toBe(false);
    expect(isDeepAuthorised(null)).toBe(false);
  });
});

describe("deep health with a configured token", () => {
  it("accepts the exact bearer token only", async () => {
    vi.resetModules();
    vi.stubEnv("HEALTH_TOKEN", "s3cret-token-value");
    const mod = await import("@/server/health");
    expect(mod.isDeepAuthorised("Bearer s3cret-token-value")).toBe(true);
    expect(mod.isDeepAuthorised("Bearer s3cret-token-valuX")).toBe(false);
    expect(mod.isDeepAuthorised("Bearer short")).toBe(false);
    expect(mod.isDeepAuthorised(null)).toBe(false);
    vi.unstubAllEnvs();
    vi.resetModules();
  });
});
