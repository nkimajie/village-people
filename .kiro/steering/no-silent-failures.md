---
inclusion: always
---
# No silent failures

Every failure is either handled with a visible, localised, in-world state or it is a bug.

1. No empty `catch {}`. Every catch either (a) maps to a typed error (`AppError` with `code` from the union in `src/domain/errors.ts`: `parse_unknown_layout | pdf_password | pdf_scanned | file_too_large | unsupported_format | network | ai_cap | ai_rate | ai_unavailable | fx_stale | storage_quota | storage_blocked | worker_crash | generic`) and shows the matching message key (`err.*`), or (b) rethrows.
2. Every async UI action has four states: idle, pending (with a progress or lantern indicator), success (toast or visible change), error (ErrorState or toast with Retry). Tests cover the error state for each screen.
3. Fallbacks are announced, never hidden: the AI badge reads "The Elders answer" when templates run; FX shows "reference rate (snapshot, {date})" when stale; the limiter fallback logs one server warning.
4. Workers: the parse worker posts `{type:"error", code, detail}`; the client turns worker `onerror`/`messageerror` into `worker_crash` and offers "Try again" (restarts the worker).
5. Dexie: `QuotaExceededError` → `storage_quota` with guidance; private-mode `storage_blocked` → the app still works in memory for the session and says so.
6. Route Handlers return typed JSON errors `{ ok:false, code, retryAfterSec? }` with correct HTTP status (400/401/413/429/503); never a stack trace.
7. `error.tsx` and `not-found.tsx` are in-world (Part 1 §5.17–5.18) and log the digest.
8. Zod-parse every boundary: env, route inputs, worker messages, Dexie reads of versioned records, AI structured output, imported JSON.
9. Tests assert error paths, not only happy paths: each parser has a malformed-input test; each route has a 4xx test; each screen has an error-state test.
