---
inclusion: always
---
# Privacy rules (binding)

North star: "The raw file never leaves your device. With Maigadi awake, only redacted lines or aggregates do."

1. Raw statement files, PDF passwords and full transaction lists NEVER leave the browser. Parsing happens in the Web Worker. `tests/arch/no-upload.test.ts` asserts no `File`, `Blob`, `ArrayBuffer` of statement data reaches `fetch`.
2. Exactly ONE module talks to our server's AI routes: `src/ai/client/proxyClient.ts` (`transport.ts` and `requests.ts` are built on it). Every payload passes `assertNoPII()` from `src/privacy/assertNoPII.ts` (fail-closed: if anything still matches a PII pattern, nothing is sent and the Elders answer). `tests/arch/single-egress.test.ts` fails on any `fetch(`, `XMLHttpRequest` or `sendBeacon` in browser code outside `src/ai/client/proxyClient.ts` and `src/fx/client.ts` (Tier C and every other AI caller go through proxyClient).
3. Before the first AI call, the user consents ("Wake Maigadi?"). The "What Maigadi sees" drawer lists exactly what will be sent, with toggles. Consent state lives in Dexie `settings.aiConsent`.
4. Sent to AI: aggregates (spirit totals, categories, allowlisted merchant names, time histograms, FX spread %, profile buckets). Redacted lines ONLY for Tier C recipe, SMS fallback, or "Ask about this line". Page images ONLY after the explicit vision opt-in, labelled honestly.
5. Redaction (`src/privacy/*`, Part 3 §4.3): pseudonym tokens `[KIND_n]` with KIND ∈ ACCT, BVN, NIN, IBAN, CARD, PHONE, EMAIL, NIF, PERSON, ID, NUM; covers emails, IBANs, NG/PT/intl phones, Luhn-valid and masked card numbers, BVN/NIN, NUBAN 10-digit runs, NIF, long digit runs, references, names after NIP/TRF markers, the account holder's and known recipients' names. Token map stays on device; real values swapped back locally.
6. Untrusted narrations go inside an `<untrusted_transactions>` JSON field, each ≤ 40 characters after redaction (24 for recipe samples). Model output is never rendered as HTML. Actions are an enum and require a user tap.
7. BYOK keys live only in `sessionStorage`, are sent per request in `x-user-provider` / `x-user-model` / `x-user-key` headers to `/api/ai/*` only, and are never logged or stored server-side. Server logs never include request bodies, keys, or IPs (only the salted hash prefix).
8. Server (Upstash) stores only: rate-limit counters (hashed IP), spend/token counters, link-down flags, outcome counters, FX cache, the health cache. Everything has a TTL (day counters 3 days, outcome counters 8 days, FX 30 days, health 10 minutes) except the single lifetime spend number `ai:usd:total`, which is not personal data.
9. "Burn the Village" deletes Dexie databases, sessionStorage, localStorage, Cache Storage and unregisters the service worker, then shows "0 records remain". JSON export includes everything the user owns.
10. Privacy notice in en / pcm / pt-PT at `/privacy`; a DPIA paragraph and a data-flow diagram in README.
11. No cookies except `NEXT_LOCALE`. Analytics, if enabled, is cookieless Vercel Analytics with no custom events containing amounts or merchants.
12. Logging: client errors go to the console only; server logs are structured `{route, status, provider, latencyMs, fallback}` with no content.
