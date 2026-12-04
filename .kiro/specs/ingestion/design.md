# Design Document

**Sources:** Part 2 §4 (data model, Dexie), §5 (pipeline), §9.2–9.4 (tests and specimens); Part 1 §5.4–5.5 (Offering and Scribe behaviour, for the client RPC contract only. The UI is built in `village-ui`).

## Design notes

- Follow Part 2 §5 exactly.
- The worker RPC contract is in `src/ingest/worker/client.ts`. Messages are Zod-validated: `progress`, `needPassword`, `scanned`, `result`, `error`.
- The Tier C client calls `/api/ai/extract` through `src/ai/client/proxyClient.ts` (created here in its complete form if `privacy-guard` has not run yet). Until `ai-router` exists, that route returns the typed fallback, so Tier C cleanly falls to Tier D. Tier C is complete code from the start, and its e2e coverage is finished in `ai-router`.


## Decisions made during build

- `src/domain/schemas.ts` holds primitives, enumerations and ingestion records (§4.1–§4.5), and `src/domain/schemas.app.ts` holds the rest (§4.6–§4.13). One file would be over the 400-line limit in structure.md. Schemas keep the BUILD.md names, and `types.ts` derives every type with `z.infer`.
- `z.string().datetime()` from BUILD.md is written `z.iso.datetime()` because the first form is deprecated in zod 4.6 and lint fails on deprecated APIs.
- `fingerprint()` is async because it uses Web Crypto `subtle.digest`, which exists in the worker, the browser and Node 22. Parsing already runs async in the worker.
- `formatMoney` takes the domain `Money` shape (`amountMinor: number`, a safe integer) and also accepts `bigint` for sums that may exceed 2^53.

- In `TIME_RE`, a zone suffix (Z or ±hh:mm) is accepted only after a time of day. Without that rule `01-03-2026` read `-2026` as an offset. P-DATE found this.
- The P-MONEY monotonicity property bounds amounts to 10^8 minor units, so 10^8 × rate (< 10^4) × 10^3 (exponent gap) stays below 2^53. Overflow throws by design and has its own unit test.
- Dexie version blocks are data (`SCHEMA_VERSIONS` in `src/db/migrations.ts`) that the `VillageDb` constructor replays, so the migration tests and the class share one source. A fresh database stamps `meta.appSchema` in `on("populate")`, because `upgrade` only runs when an older database is opened.
- The i18n spec created an early `settings` + `meta` version 1. It was never deployed, so ingestion task 4 replaced it with the full 23-table version 1 and did not add a version 2.
- Layouts are grouped into `src/specimen/layouts/nigeria.ts` (9), `europe.ts` (6) and `index.ts` (`lantern-mfb` plus the lookup), not one file each. The 16 definitions are small data records, and one file per bank would duplicate the cell helpers.
- `@pdf-lib/fontkit` 1.1.1 crashes while subsetting Noto Sans (`TTFSubset.encode`: `stream` is undefined), so specimen PDFs embed the full font (`subset: false`). That is about 370 KB per PDF and 5.2 MB for all 39 fixtures. Output stays byte-deterministic.
- `lantern-mfb-encrypted.pdf` cannot be reproduced byte for byte because AES-256 uses a random IV. The stable test asserts that it exists and declares `/Encrypt`, and ingestion task 10 proves the password flow on it.
- Added `lantern-mfb-30-pages.pdf` (780 rows), `lantern-mfb-utf16.csv` and `lantern-mfb-serials.xlsx` for the perf test (task 25), the decode test (task 8) and the Excel serial test (task 9).
- Renderers take font bytes and a deflate function as arguments, so `src/specimen` never reads the filesystem and runs unchanged in the scripts, tests and MCP server.
- The worker host is a pure router: `createWorkerHost(post, handlers)`. Task 6 builds and tests the protocol, host, client, password round-trip, cancel, crash and restart with injected handlers. `parse.worker.ts` binds the real handlers in task 23, once sniffing, the readers and the pipeline exist, so no placeholder worker ships in between.
- `render-pages` needs a reply, so the protocol adds a `pages` message (`{ page, mime: "image/jpeg", bytes }[]`) that Part 2 §5.2 does not list.
- PapaParse guessed `,` for semicolon Portuguese exports, which have leading title rows and comma decimals. `guessDelimiter` picks the delimiter whose most common per-line count covers the most lines (at least 60%), counted after removing quoted text, and passes it to PapaParse explicitly. Sniffing uses the same rule, so pasted SMS alerts with comma-grouped amounts are not mistaken for CSV.
- The windows-1252 encoder lives in `src/ingest/csv/cp1252.ts` and the specimen renderer imports it, so ingestion never depends on the specimen module.
