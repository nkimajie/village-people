# PROGRESS — Village People: Who Dey Chop My Money?
Live URL: not yet deployed
Repo: https://github.com/nkimajie/village-people
Last updated: 2026-12-04T21:51:58Z

## Current position
Spec: ingestion · Task: 11 · Status: TODO

## Specs
| # | Spec | Tasks done / total | Status |
|---|---|---|---|
| 1 | north-star | 13/14 | BLOCKED (task 14: first deploy) |
| 2 | i18n | 9/9 | DONE |
| 3 | ingestion | 10/25 | DOING |
| 4 | spirits-fx | 0/16 | TODO |
| 5 | privacy-guard | 0/10 | TODO |
| 6 | ai-router | 0/12 | TODO |
| 7 | village-ui | 0/26 | TODO |
| 8 | twin-agent-profile | 0/10 | TODO |
| 9 | calm-view-dashboard | 0/6 | TODO |
| 10 | tales-and-sharing | 0/7 | TODO |
| 11 | demo-and-submission | 0/9 | TODO |

## Task log
| Spec#Task | Status | Commit | Notes |
|---|---|---|---|
| north-star#1 | DONE | 92c9141 | scaffolded with create-next-app@16.4.6 in /tmp then copied; tailwind via @tailwindcss/postcss |
| north-star#2 | DONE | 92c9141 | all pins installed; @types/node 22.20.7 added for vitest peer; xlsx vendored |
| north-star#3 | DONE | a53fd9a | check-stubs, check-copy, check-i18n, check-glyphs with failing-sample tests |
| north-star#4 | DONE | a53fd9a | eslint flat config + no-literal-jsx-text, vitest projects, playwright 4 projects + smoke |
| north-star#5 | DONE | 6b037cd | zod env, upstash sliding window + memory fallback, sha256 ip hash |
| north-star#5 | DONE | 6559b59 | zod env, upstash sliding window + memory fallback, sha256 ip hash |
| north-star#6 | DONE | d06c355 | CSP and 5 headers via next.config; e2e on production build |
| north-star#7 | DONE | 7a3ef31 | 5 arch tests with detector self-checks |
| north-star#8 | DONE | da9e514 | shallow {ok,redis,version}; deep=1 bearer check, constant-time |
| north-star#11 | DONE | a84ad94 | secret-scan.mjs, pre-commit-audit.mjs (+git hooks), .env.example; BUILD.md exempt from content scan (quotes a fake key) |
| north-star#12 | DONE | 5f9dd46 | ci.yml (verify, e2e, lighthouse, build-without-secrets), health.yml, lighthouserc.json, check-bundle.mjs; baseline / first-load 131.4 KB gz of 170 |
| north-star#13 | DONE | e407660 | kiro-stats.mjs with --check; README skeleton with real sections only |
| north-star#9 | DONE | cca3b5c | layout shell, 4 fonts (Inter+Grenze preloaded), 404/error, manifest, icons via playwright |
| north-star#10 | DONE | ed40d3c | sw.js from scripts/sw.template.js with sha; offline e2e passes on all 4 projects |
| i18n#1 | DONE | 610e00a | next-intl without routing; cookie NEXT_LOCALE; html lang; strict onError via VP_STRICT_I18N |
| i18n#2 | DONE | 5d87681 | formatMoney from minor units via exact decimal strings; date/time/percent/month helpers |
| i18n#3 | DONE | 9573cf7 | 427 keys x 3 locales from Part 1 §8 and §3.2; pt-PT written; all pcm and pt-PT flagged in _meta |
| i18n#4 | DONE | 89de503 | parity, tested regex ICU slot parser (plural/select), pt-PT deny list, spirit digit rule, _meta keys and shape |
| i18n#5 | DONE | 1e6b606 | real-file checks (spirit keys, roast absence, meta coverage) + failing fixtures |
| i18n#6 | DONE | 799ceb3 | rule built in north-star#4; edge-case tests added (accents, symbols, aria-hidden false, fragments) |
| i18n#7 | DONE | 2a78519 | setLocale action + Dexie settings.locale + router.refresh; settings repo with zod on read and write |
| i18n#8 | DONE | 2a78519 | e2e on all 4 projects: html lang, cookie, Dexie row, reload, unknown-cookie fallback |
| i18n#9 | DONE | c15ae1a | new-locale.ts and list-native-review.ts with tests; 854 review items pending |
| ingestion#1 | DONE | 1acf949 | schemas (2 files) + z.infer types, ulid ids, AppError union, category meta, sha-256 fingerprint; P-FP |
| ingestion#2 | DONE | a99be82 | minor/currency/rational/parseAmount/format; 60-shape table; P-AMT, P-MONEY green at FC_RUNS=1000 |
| ingestion#3 | DONE | ec22ef5 | parseDate (en/pt month names, times, AM/PM), inferOrder (inversions + country prior), tz, window; P-DATE at FC_RUNS=1000 |
| ingestion#4 | DONE | 21378db | 23-table v1 schema from migrations registry, populate stamp, repos (settings/meta/files/transactions), demoDb, DbProvider, lifecycle |
| ingestion#5 | DONE | 4f9e252 | prng, generator, 16 layouts, csv/xlsx/html-xls/pdf/scanned/sms renderers, catalog of 39 fixtures, byte-stable test |
| ingestion#6 | DONE | ab8a016 | zod protocol, host router (password, cancel, typed errors), client with worker_crash + restart, grid cache; parse.worker.ts bound in task 23 |
| ingestion#7 | DONE | 3e4fa73 | pdf (junk prefix), xlsx (workbook in zip), OLE xls, html/SpreadsheetML, csv by line-coverage delimiter, txt; tested on fixtures |
| ingestion#8 | DONE | 3e4fa73 | decode (BOM, strict utf-8, cp1252, mojibake repair), readCsv with own delimiter guess; P-CSV green at FC_RUNS=1000 |
| ingestion#9 | DONE | d6a509c | readWorkbook: dense read, formatted text, date-serials to ISO (1900/1904), sheet scoring, merged headers, account hints; html-as-xls |
| ingestion#10 | DONE | 9ae2858 | loadPdf (pdf.js injected; password round trip; cancel and corrupt mapped), textItems filter (blank, rotated, tiny/giant, out of box, fake-bold); encrypted specimen opens with lantern123 |

## BLOCKED items
| Item | Reason | Env vars / account action needed | Fallback in place |
|---|---|---|---|
| north-star#14 first deploy | No Vercel CLI or account access in this environment | BUILD.md §6.3: create the Vercel project from the GitHub repo `nkimajie/village-people`; set `LIVE_URL` repo variable and `HEALTH_TOKEN` secret for health.yml | `npm run build` passes locally with an empty environment |
| AI keys (ai-router, later) | Provider key and Upstash database must be created by the builder | BUILD.md §6.4–6.5: `ANTHROPIC_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`, `HEALTH_TOKEN` | Elders answer and in-memory limiter |

## Verified facts
| Fact | Source | Result |
|---|---|---|
| Hook v1 JSON field names | BUILD.md §4.1 template used as written | Not verified against the Kiro Hook UI (no UI access in this session). Recheck `.kiro/hooks/*.json` against a hook the IDE writes. |
| `@cantoo/pdf-lib` encrypt API (BUILD.md [verify]) | node_modules/@cantoo/pdf-lib/cjs/api/PDFDocument.d.ts | Confirmed: `pdfDoc.encrypt({ userPassword, ownerPassword, permissions })`, default cipher AES-256 |
| Autopilot is on | Session context | Not observable from the agent. The builder must confirm Settings → Agent → Autopilot. |

## UI checks
- 2026-12-03 (chrome-devtools MCP, 412×915, dev server): `/` renders cleanly with no overflow, readable contrast and a visible focus outline on the language select. The console was clean after a fix.
- Bug found and fixed: `compiler.define` received `JSON.stringify(false)`, the string "false", which is truthy, so dev tried to register `/sw.js` and logged a 404 and a warning. `next.config.ts` now uses the build phase and real booleans, with a regression test in `tests/unit/config/next-config.test.ts`.
- Not yet checkable: `/village?demo=1`, `/calm`, `/offering`, `/design` and `/tales/demo` do not exist until village-ui, calm-view-dashboard and tales-and-sharing. The perf trace waits for `/village`.

## Decisions made during build
- Spec files were generated mechanically from BUILD.md Part 4 §3 (requirements, design notes, tasks) by splitting each spec section. Requirement bullets became `### Requirement N` headings.
- Hooks with two entries (secret-sentry, haunt-the-readme) use suffixed names (`-pre`/`-post`, `-create`/`-delete`).

## Definition of done
| Item | Evidence |
|---|---|
