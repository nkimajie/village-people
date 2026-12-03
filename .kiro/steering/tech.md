---
inclusion: always
---
# Tech stack and rules

## Shape
- ONE Next.js app (App Router, TypeScript strict, React 19, Tailwind CSS v4) deployed on Vercel. No separate backend. Server logic = Route Handlers under `src/app/api/*` only.
- Statement parsing runs client-side in a Web Worker (`src/ingest/worker/parse.worker.ts`). Raw files never leave the device.
- User and financial data: on-device only, IndexedDB via Dexie (`src/db/db.ts`; demo data in a separate `village-demo` database).
- Server store: Upstash Redis only, for rate limiting, the AI spend/token counter, and the FX cache. Nothing user-identifying is stored; IPs are hashed with a salt.
- AI: Vercel AI SDK 7 provider registry; chains per role from env vars (`AI_CHAIN_FAST`, `AI_CHAIN_EXTRACT`, `AI_CHAIN_VISION`). Default link `anthropic:claude-haiku-5-5|effort=low`. Any provider: Anthropic, OpenAI, Google Gemini, OpenRouter, Amazon Bedrock (one registry entry + one env key per new provider). Keys live in Vercel env vars, never `NEXT_PUBLIC_*`.
- FX: Frankfurter (reference rates) through `/api/fx`, with a committed monthly snapshot fallback.

## Pinned versions (exact; `.npmrc` has save-exact=true, engine-strict=true)
Node 22 LTS (`>=22.11 <25`) · next 16.4.6 · react/react-dom 19.3.1 · typescript 6.0.3 · @types/react 19.3.3 · tailwindcss + @tailwindcss/postcss 4.3.5 · eslint-config-next 16.4.6 · motion 14.14.0 · gsap 3.15.1 · @gsap/react 2.1.2 · lenis 1.3.30 · howler 2.2.4 (+ @types/howler 2.2.13) · ios-haptics 3.3.0 · three 0.187.0 · @react-three/fiber 9.8.2 · @react-three/drei 10.7.9 · next-intl 4.16.2 · dexie 4.4.7 · dexie-react-hooks 4.4.0 · zod 4.6.7 · ai 7.0.188 · @ai-sdk/react 4.0.193 · @ai-sdk/anthropic 4.0.113 · @ai-sdk/openai 4.0.128 · @ai-sdk/google 4.0.130 · @ai-sdk/amazon-bedrock 5.0.153 · @openrouter/ai-sdk-provider 3.1.0 · @upstash/ratelimit 2.2.4 · @upstash/redis 1.41.1 · pdfjs-dist 6.5.438 · xlsx 0.20.3 from `vendor/xlsx-0.20.3.tgz` ONLY · papaparse 5.7.1 · chrono-node 2.10.3 · vitest 5.1.2 · @vitest/coverage-v8 5.1.2 · @vitejs/plugin-react 6.3.1 · jsdom 31.0.1 · fast-check 4.11.0 · @fast-check/vitest 0.6.1 · fake-indexeddb 6.2.8 · @testing-library/react 16.3.3 · @playwright/test 1.65.2 · @axe-core/playwright 4.14.1 · @modelcontextprotocol/sdk 1.32.2 · @vercel/analytics 2.0.1. Packages "resolved at scaffold" in BUILD.md Part 2 §2.1 are pinned exactly on first install and recorded here by editing this file.
Resolved at scaffold (2026-12-03): server-only 0.0.1 · tsx 4.23.15 · @cantoo/pdf-lib 2.11.1 · @pdf-lib/fontkit 1.1.1 · @types/three 0.187.0 · @types/papaparse 5.5.2 · @types/node 22.20.7 (vitest 5.1.2 peers need ^22 or >=24; create-next-app shipped ^20) · typescript-eslint 8.74.0 · @types/react-dom 19.3.0 · eslint 9.39.5.

## Never install
react-pageflip, @tsparticles/*, @rive-app/*, @lottiefiles/*, html-to-image, modern-screenshot, typescript@7, xlsx from the npm registry, gsap-trial, tesseract.js, any ORM, any database client other than @upstash/redis, any analytics that sets cookies.

## Rules
- Upgrade one package per commit, full `npm run verify` before committing. Never use `@latest` in package.json.
- Before using any library API, check the installed version's docs with Context7.
- Next 16: `proxy.ts` replaces `middleware.ts`; we use neither (next-intl runs without i18n routing).
- Motion (`motion/react`, `LazyMotion` + `m.*`) for React-state animation; GSAP (`useGSAP`) for timelines. Never animate the same property of the same element with both.
- Server-only modules import `server-only`. Server packages (`@upstash/*`, `@ai-sdk/*`, `ai` server APIs) are banned outside `src/server/**` and `src/app/api/**` (ESLint `no-restricted-imports` + `tests/arch/imports.test.ts`).
- Money is integer minor units (`bigint`-safe helpers in `src/money`); see money-math.md.
- `main` must always build with zero env vars set.
- AI SDK 7 names: `stopWhen: isStepCount(n)`; built-in `timeout: { firstChunkMs, chunkMs, totalMs }`; `toUIMessageStreamResponse()`; `Output.object({ schema })`. Haiku 5.5 rejects `temperature`/`topP` — never send them to it.
- Kiro credits/keys are never used by the app at runtime.
