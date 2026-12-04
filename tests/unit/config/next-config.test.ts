import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import { describe, expect, it } from "vitest";
import config from "../../../next.config";

type Defines = Record<string, unknown>;
const defines = (phase: string): Defines => (config(phase).compiler as { define: Defines }).define;

async function csp(phase: string): Promise<string> {
  const rules = await config(phase).headers?.();
  const header = rules?.[0]?.headers.find((h) => h.key === "Content-Security-Policy");
  return header?.value ?? "";
}

describe("next.config phases", () => {
  it("marks the dev server as not production, with real booleans (a string 'false' is truthy)", () => {
    expect(defines(PHASE_DEVELOPMENT_SERVER)["__VP_PRODUCTION__"]).toBe(false);
  });

  it("marks production build and server as production", () => {
    expect(defines(PHASE_PRODUCTION_BUILD)["__VP_PRODUCTION__"]).toBe(true);
    expect(defines(PHASE_PRODUCTION_SERVER)["__VP_PRODUCTION__"]).toBe(true);
  });

  it("only allows eval and websockets in development", async () => {
    expect(await csp(PHASE_DEVELOPMENT_SERVER)).toContain("'unsafe-eval'");
    expect(await csp(PHASE_PRODUCTION_BUILD)).not.toContain("'unsafe-eval'");
    expect(await csp(PHASE_PRODUCTION_BUILD)).toContain("connect-src 'self';");
  });
});
