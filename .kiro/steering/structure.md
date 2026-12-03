---
inclusion: always
---
# Repository structure (canonical; full tree in docs/BUILD.md Part 2 §3)

- `src/app/` — routes: `/` (entry router + language picker), `/welcome`, `/offering`, `/offering/scribe/[fileId]`, `/scan`, `/village`, `/village/spirit/[id]`, `/village/spirit/[id]/banish`, `/rescued`, `/maigadi`, `/calm`, `/tales`, `/tales/[month]`, `/goals`, `/history`, `/settings`, `/privacy`, `/about`, `/design`, `not-found.tsx`, `error.tsx`.
- `src/app/api/` — `ai/chat`, `ai/extract`, `ai/vision`, `ai/narrate`, `fx`, `health`. Nothing else server-side.
- `src/i18n/` — next-intl request config, locales, Intl formatting, setLocale server action.
- `messages/` — `en.json`, `pcm.json`, `pt-PT.json`, `_meta.json` (native-review flags). ALL user-facing text lives here.
- `src/money/`, `src/dates/`, `src/domain/` — primitives, types, Zod schemas, fingerprints.
- `src/db/` — Dexie schema, migrations, repos, demo db, burn.
- `src/ingest/` — worker, sniff, pdf, excel, csv, sms, tierA–D, normalise, reconcile, dedupe, confidence, pipeline.
- `src/merchants/` — merchant normalisation and dictionary.
- `src/spirits/` — config, registry, engine, attribution, projection, detectors/*, familyDuty, recurrence, incomes, goalDelay, triage, rescue, roster.
- `src/fx/` — currency reference rates client and conversion (NOT visual effects).
- `src/fx-visual/` — visual effects: tier detection, FxProvider, motion, gsap, timelines, canvas, webgl, audio, haptics.
- `src/actions/` — cancel guides, letters, .ics, caps, curfews, corridors, export/import.
- `src/data/` — versioned JSON config: fees.*.json, bundles, corridors, cancel-guides, helplines, fx-snapshot (generated).
- `src/privacy/` — isomorphic redaction, `assertNoPII`, untrusted wrapping, merchant allowlist (Part 3 §4).
- `src/ai/shared/`, `src/ai/client/`, `src/ai/elders/` — AI types and tool schemas; browser side (proxyClient single egress, consent, context, transport, tool executors, BYOK); deterministic Elders answers (Part 3 §0).
- `src/server/` — env, redis, ratelimit (shared limiter factory), `ai/*` (registry, chains, router, spend, limits, guard, prompts, health, log), fx provider + cache.
- `src/design/` — tokens.ts (single source), patterns, icons, components.
- `src/scene/` — VillageScene, layers, spirits, Maigadi, owl.
- `src/features/` — screen-level feature modules (onboarding, offering, scan, village, calm, chat, tales, settings, share).
- `src/specimen/`, `src/demo/` — synthetic specimen generator and the Demo Village story.
- `mcp/village-oracle/` — custom MCP server (stdio, TypeScript) sharing engine code.
- `scripts/` — build, check and hook scripts.
- `tests/` — `unit/`, `pbt/`, `arch/`, `e2e/`, `design/`, `smoke/`, `fixtures/`.
- `docs/` — `BUILD.md`, `SUBMISSION.md`, `VIDEO.md`, `privacy-dpia.md`, `architecture.svg`, `screenshots/`, `gifs/`.
- Root: `AGENTS.md`, `PROGRESS.md`, `README.md`, `LICENSE` (MIT), `.env.example`, configs.

Rules: one component per file; named exports; files ≤ 400 lines (split otherwise); `index.ts` barrels only at package roots (`src/spirits`, `src/ingest`, `src/design/components`); path alias `@/*` → `src/*`; tests mirror source paths.
