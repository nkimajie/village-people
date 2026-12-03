import { describe, expect, it } from "vitest";
import { sourceFiles } from "./walk";

// The browser reaches the network only through these modules (BUILD.md Part 4 hook privacy-pbt).
const ALLOWED = (rel: string): boolean =>
  rel === "src/ai/client/proxyClient.ts" ||
  rel === "src/fx/client.ts" ||
  rel.startsWith("src/server/") ||
  rel.startsWith("src/app/api/");

const EGRESS = /\bfetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|new\s+WebSocket|new\s+EventSource/;

describe("single network egress", () => {
  it("only the proxy client, the FX client and server code call the network", () => {
    const offenders = sourceFiles("src")
      .filter((f) => !ALLOWED(f.rel))
      .filter((f) => EGRESS.test(f.text))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("the detector recognises each egress form", () => {
    for (const s of ["fetch(url)", "fetch (url)", "new XMLHttpRequest()", "navigator.sendBeacon(u)", "new WebSocket(u)"]) {
      expect(EGRESS.test(s), s).toBe(true);
    }
    expect(EGRESS.test("const prefetched = 1")).toBe(false);
  });
});
