---
inclusion: fileMatch
fileMatchPattern: ["tests/**", "src/money/**", "src/dates/**", "src/ingest/**", "src/spirits/**", "src/fx/**", "src/actions/**", "src/privacy/**", "src/ai/**", "src/server/ai/**", "vitest.config.ts", "playwright.config.ts"]
---
# Testing and property-based testing (see docs/BUILD.md Part 2 §9, Part 3 tests)

- Vitest projects: `unit-node`, `unit-dom` (jsdom + fake-indexeddb), `pbt`. Playwright projects: `mobile-chrome`, `mobile-safari`, `desktop-chrome`, `reduced-motion`.
- fast-check: `numRuns = FC_RUNS ?? 200` (CI 1000). Failing seeds are printed and added to the file's `regressions` array and replayed forever.
- Arbitraries live only in `tests/pbt/arbitraries.ts`.
- No network in any test (fetch guard). AI routes in e2e are intercepted with recorded fixtures; FX with fixture series.
- Required properties (one file each, IDs used in commit messages and the README):
  P-AMT, P-DATE, P-CSV, P-PDF, P-CHROME, P-REC, P-DEDUPE, P-FP, P-SPEC, P-RECIPE, P-RECUR, P-ATTR, P-SCALE, P-FXPOS, P-FAMILY, P-ECHO, P-MID, P-RESCUE, P-GOAL, P-SIZE, P-DET, P-ICS, P-EXPORT, P-SMS, P-MONEY (Part 2 §9.3); P1–P8 privacy (`tests/pbt/privacy/`), P-ROUTER = R1–R3 (router always returns a valid result; spend is conservative; chain parsing is total), P-NODIGIT = S1–S2 (model text never carries digits into the UI), P-SLOTS = S3–S6 (every slot is filled from facts) (`tests/pbt/ai/`, Part 3 §5).
- Coverage thresholds: money, dates, ingest, spirits, fx, actions ≥ 90% lines and branches; repo ≥ 75%.
- Never lower `numRuns`, coverage thresholds, tolerances or budgets to pass. Never add `.skip`, `.only`, `test.fixme` or `test.todo` (check-stubs fails on them in tests too).
- Every bug fix adds a regression test first.
- e2e must also run axe (`wcag2a, wcag2aa, wcag21aa, wcag22aa`) with 0 violations on every listed route.
