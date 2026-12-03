import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";
import village from "./eslint/plugin.js";

const SERVER_ONLY_PACKAGES = [
  "@ai-sdk/*",
  "ai",
  "@upstash/*",
  "@openrouter/*",
  "server-only",
];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx,mts}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Money in minor units never goes through raw * or /. Use src/money helpers (mulRatio, divRound).
      "no-restricted-syntax": [
        "error",
        {
          selector: "BinaryExpression[operator=/[*\\/]/] > Identifier[name=/Minor$/]",
          message: "Use src/money helpers for minor-unit maths",
        },
      ],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
  {
    // Server-side packages stay on the server: banned everywhere except the server and API routes.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/**", "src/app/api/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: SERVER_ONLY_PACKAGES }],
    },
  },
  {
    // User-facing text lives in messages/*.json. Tests and the design page may use literals.
    files: ["src/**/*.tsx"],
    plugins: { village },
    rules: { "village/no-literal-jsx-text": "error" },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/pdfjs/**", "vendor/**", "mcp/village-oracle/dist/**", "coverage/**", "test-results/**", "playwright-report/**"]),
]);
