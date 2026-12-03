# Implementation Plan

- [ ] 1. `src/privacy/detectors.ts`, `redact.ts`, `allowlist.ts` (complete per Part 3 §4.3) and the in-memory `RedactionSession` per thread. Properties P1, P3, P4, P5, P6, P7 (Part 3 §5.3).
- [ ] 2. `src/privacy/assertNoPII.ts` (fail-closed). Property P2.
- [ ] 3. `src/ai/client/proxyClient.ts`: the single egress point. It runs `hasConsent` and `assertNoPII`, adds the locale, consent version, BYOK headers and the failover-drill header, and maps typed fallbacks. `transport.ts` and `requests.ts` are built on it. Tests and `tests/arch/single-egress.test.ts`.
- [ ] 4. `src/ai/client/buildContext.ts`: builds the `AiContext` ("What Maigadi sees") from engine output and profile buckets (Part 3 §3.3). Test: the payload contains no formatted amount and no raw narration unless the line-level consent is on.
- [ ] 5. `src/privacy/untrusted.ts`: `wrapUntrusted` and `clampNarration`. Property P8 (injection strings stay inside the tag, length ≤ 40).
- [ ] 6. Consent model in Dexie `settings.aiConsent` (`{ granted, grantedAt, shareAggregates, shareRedactedLines, visionOptIn }`, Part 2 §4.11), plus `hasConsent`, `requireConsent`, `useConsent()` in `src/ai/client/consent.ts`; `tests/unit/ai/consent.test.ts` (no fetch for any of the 9 request kinds without consent).
- [ ] 7. `src/actions/exportImport.ts` (property P-EXPORT), schema-versioned, with Zod validation on import and a merge-vs-replace prompt.
- [ ] 8. `src/db/burn.ts` with its verification counts, `tests/unit/db/burn.test.ts`, and `tests/e2e/burn.spec.ts`.
- [ ] 9. Privacy notice content (Part 3 §4.8) in the three message files, the `/privacy` static page (server component, readable without JS, showing `PRIVACY_CONTROLLER` and `PRIVACY_CONTACT`), and `docs/privacy-dpia.md` (Part 3 §4.7).
- [ ] 10. `tests/e2e/export-import.spec.ts`, and a network-assertion e2e `tests/e2e/no-raw-upload.spec.ts`: Playwright records every request during an upload + scan + chat flow and asserts that no request body contains specimen narrations or file bytes. Request bodies are allowed to contain only redacted tokens and aggregates.
