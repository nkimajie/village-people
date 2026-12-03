import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
};

export default defineConfig({
  resolve: { alias },
  test: {
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.d.ts", "src/app/**/layout.tsx", "src/app/**/page.tsx"],
      thresholds: { lines: 85, functions: 85, branches: 80, statements: 85 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit-node",
          environment: "node",
          include: ["tests/unit/**/*.test.ts", "tests/arch/**/*.test.ts", "tests/design/**/*.test.ts"],
          setupFiles: ["tests/setup-node.ts"],
        },
      },
      {
        extends: true,
        plugins: [react()],
        test: {
          name: "unit-dom",
          environment: "jsdom",
          include: ["tests/dom/**/*.test.{ts,tsx}"],
          setupFiles: ["tests/setup-dom.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "pbt",
          environment: "node",
          include: ["tests/pbt/**/*.test.ts"],
          setupFiles: ["tests/setup-node.ts"],
          testTimeout: 60_000,
        },
      },
    ],
  },
});
