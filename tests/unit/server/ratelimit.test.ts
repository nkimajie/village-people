import { describe, expect, it } from "vitest";
import { createLimiter, createMemoryLimiter, hashIp, identify } from "@/server/ratelimit";

describe("hashIp", () => {
  it("returns 16 lowercase hex characters", () => {
    expect(hashIp("203.0.113.9", "salt")).toMatch(/^[0-9a-f]{16}$/);
  });

  it("is stable for the same input and differs by salt and by ip", () => {
    expect(hashIp("203.0.113.9", "s")).toBe(hashIp("203.0.113.9", "s"));
    expect(hashIp("203.0.113.9", "s")).not.toBe(hashIp("203.0.113.9", "t"));
    expect(hashIp("203.0.113.9", "s")).not.toBe(hashIp("203.0.113.10", "s"));
  });

  it("never contains the ip", () => {
    expect(hashIp("203.0.113.9", "s")).not.toContain("203");
  });
});

describe("memory limiter", () => {
  it("allows up to the limit then blocks", async () => {
    let t = 1_000;
    const l = createMemoryLimiter({ name: "t", limit: 3, windowSeconds: 60 }, () => t);
    const results = [];
    for (let i = 0; i < 4; i += 1) results.push(await l.check("a"));
    expect(results.map((r) => r.success)).toEqual([true, true, true, false]);
    expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0]);
    t += 1;
  });

  it("slides: hits leave the window after windowSeconds", async () => {
    let t = 0;
    const l = createMemoryLimiter({ name: "t", limit: 2, windowSeconds: 10 }, () => t);
    await l.check("a");
    t = 5_000;
    await l.check("a");
    expect((await l.check("a")).success).toBe(false);
    t = 10_001;
    expect((await l.check("a")).success).toBe(true);
    expect((await l.check("a")).success).toBe(false);
  });

  it("counts identifiers separately and reports reset time", async () => {
    const l = createMemoryLimiter({ name: "t", limit: 1, windowSeconds: 30 }, () => 100);
    await l.check("a");
    const blocked = await l.check("a");
    expect(blocked.success).toBe(false);
    expect(blocked.reset).toBe(100 + 30_000);
    expect((await l.check("b")).success).toBe(true);
  });
});

describe("createLimiter without Redis", () => {
  it("falls back to the memory limiter", async () => {
    const l = createLimiter({ name: "fallback", limit: 1, windowSeconds: 60 });
    expect((await l.check("x")).success).toBe(true);
    expect((await l.check("x")).success).toBe(false);
  });
});

describe("identify", () => {
  it("hashes the first forwarded address", () => {
    const a = identify(new Headers({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" }));
    const b = identify(new Headers({ "x-forwarded-for": "198.51.100.7" }));
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
  });

  it("falls back to x-real-ip then a constant", () => {
    expect(identify(new Headers({ "x-real-ip": "198.51.100.8" }))).not.toBe(identify(new Headers()));
    expect(identify(new Headers())).toBe(identify(new Headers()));
  });
});
