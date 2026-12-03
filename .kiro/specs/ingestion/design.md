# Design Document

**Sources:** Part 2 §4 (data model, Dexie), §5 (pipeline), §9.2–9.4 (tests and specimens); Part 1 §5.4–5.5 (Offering and Scribe behaviour, for the client RPC contract only. The UI is built in `village-ui`).

## Design notes

- Follow Part 2 §5 exactly.
- The worker RPC contract is in `src/ingest/worker/client.ts`. Messages are Zod-validated: `progress`, `needPassword`, `scanned`, `result`, `error`.
- The Tier C client calls `/api/ai/extract` through `src/ai/client/proxyClient.ts` (created here in its complete form if `privacy-guard` has not run yet). Until `ai-router` exists, that route returns the typed fallback, so Tier C cleanly falls to Tier D. Tier C is complete code from the start, and its e2e coverage is finished in `ai-router`.


## Decisions made during build

_(none yet)_
