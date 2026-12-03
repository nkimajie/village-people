# Implementation Plan

- [ ] 1. `src/spirits/config.ts` and the data files:
     - `src/data/fees.ng.2026.json`, `fees.pt.2026.json`, `fees.gb.2026.json` (the fee-rules.md schema)
     - `bundles.ng.json`, `corridors.json`, `helplines.json`, `escalation.json`
     Zod loaders. A test fails on a missing `lastVerified` or `sourceUrl`.
- [ ] 2. `registry.ts`, `roster.ts`, `engine.ts` (shape, window), `attribution.ts`, `projection.ts`. Properties P-ATTR and P-DET.
- [ ] 3. `recurrence.ts` (property P-RECUR) and `detectors/madamDebitDebit.ts` (price creep, triage).
- [ ] 4. `detectors/koboTermites.ts` (fee rules, VAT, stamp-duty exemption case) and `detectors/bushBaby.ts` (micro threshold, bundle hint difference).
- [ ] 5. `detectors/midnightSpender.ts` (property P-MID) and `detectors/mrAllOfYou.ts` (baseline, orders per month).
- [ ] 6. `detectors/bunkShaker.ts`, `detectors/harmattanHaze.ts`, `detectors/oddsWhisperer.ts` (net loss), and `incomes.ts`.
- [ ] 7. `detectors/echoDebit.ts` (property P-ECHO) and `detectors/fakeAlertGhost.ts` (alert matching, unreversed failed transfers).
- [ ] 8. FX service:
     - `src/server/fx/frankfurter.ts`
     - `src/server/fx/cache.ts` (Redis, 30-day TTL, in-memory fallback)
     - `src/app/api/fx/route.ts` (Zod query, rate limit)
     - `scripts/snapshot-fx.ts` (`--soft` never fails the build when offline)
     - `src/fx/client.ts`, `reference.ts`, `conversion.ts`, `snapshot.ts`
     Tests: weekend carry, gap limit, outage → snapshot.
- [ ] 9. `familyDuty.ts` (property P-FAMILY) and `detectors/currencyVampire.ts` (spread in bps, property P-FXPOS, cheaper-corridor ranking from `corridors.json`).
- [ ] 10. `goalDelay.ts` (property P-GOAL), `triage.ts`, `rescue.ts` (property P-RESCUE), and isNew/history.
- [ ] 11. Actions:
      - `src/actions/cancelGuides.ts` + `src/data/cancel-guides.json` with exactly the 42 guide ids of Part 2 §8.1 (schema `CancelGuide` there)
      - Steps come from message keys `cancelGuides.<id>.steps.N` in all three languages.
      - `scripts/check-cancel-links.ts` is the manual network check.
- [ ] 12. `src/actions/letters.ts`: the letter types of Part 2 §8.2 (`sms-overcharge`, `stamp-duty-query`, `duplicate-debit`, `failed-transfer`, `unauthorised-subscription`, `fx-fee-disclosure`) plus `charge-query` (any unknown charge, and the fake-alert claim) and `loan-overcharge` (neutral tone). Every type × 3 locales renders with no unfilled slot.
- [ ] 13. `src/actions/ics.ts` (property P-ICS), `caps.ts`, `curfews.ts`, `corridors.ts`, `cashLog.ts`, the repayment-order planner `repayment.ts` (highest cost first), and the `batch-transfers` and `intra-bank-hint` builders (Part 2 §8).
- [ ] 14. Demo Village data:
      - `src/demo/story.ts` (Part 2 §10.3, exact planted events)
      - `scripts/build-demo.ts` (renders the 4 files, runs the real pipeline and engine, writes `demo-snapshot.json` and `tests/unit/demo/expected.json`, `--check` mode)
      - `src/demo/loadDemo.ts` (the pipeline path with an auto-password, and the snapshot fallback)
- [ ] 15. The engine acceptance tests: every EARS line of Part 2 §6.22 as a named test in `tests/unit/spirits/acceptance.test.ts`. Also `tests/unit/demo/expected.test.ts`.
- [ ] 16. The `village-oracle` MCP server (§5.3):
      - all 12 tools, the sandbox and the tests
      - enable it in `.kiro/settings/mcp.json`
      - call `get_spirits({source:"demo"})` from Kiro and record the output in `PROGRESS.md`
