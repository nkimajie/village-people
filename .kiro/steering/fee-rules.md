---
inclusion: fileMatch
fileMatchPattern: ["src/data/fees.*.json", "src/data/bundles.*.json", "src/data/corridors.json", "src/data/helplines.json", "src/spirits/detectors/koboTermites.ts", "src/spirits/detectors/bushBaby.ts", "src/spirits/detectors/currencyVampire.ts", "src/spirits/config.ts"]
---
# Fee rules (reference data, versioned)

- Fees are DATA, never hard-coded claims. Files: `src/data/fees.ng.2026.json`, `fees.pt.2026.json`, `fees.gb.2026.json`. Every entry: `{ id, country, label (message key), matchers (narration regexes), amountRule, vatRule?, exemptions?, lastVerified: "YYYY-MM-DD", sourceUrl, note }`. Schema-validated by Zod at load; a test fails if any entry lacks `lastVerified` or `sourceUrl`.
- UI and letters label every fee rule "reference" and show `lastVerified`.
- Nigeria 2026 reference entries (research of 2026-12-03; re-check sources before release):
  - Stamp duty ₦50 on electronic transfers ≥ ₦10,000, paid by sender since 1 Jan 2026 (replaced EMTL); salary payments and intra-bank transfers exempt. Source: legit.ng 2026 bank fees list.
  - VAT 7.5% on card and e-banking fees since 19 Jan 2026. Source: legit.ng.
  - SMS alerts ≈ ₦4 per alert (CBN guide); some banks deduct ₦10–₦100/month as "SMS/Email Notifications"; email alerts reported free. Source: legit.ng (CBN charges article).
  - Card maintenance reportedly scrapped; sources conflict → rule present with `confidence: "low"` and copy "reportedly scrapped — check with your bank".
  - Transfers above ₦10,000 ≈ ₦60 (CBN guide, April 2026). Source: techcabal 2026-04-27.
- Portugal / UK: account maintenance, ATM abroad, card FX markup entries with sources from the banks' public price lists (record URL + date).
- FX: Frankfurter reference rate only, labelled "reference rate"; snapshot fallback labelled with its date.
- Changing a fee value requires updating `lastVerified` and `sourceUrl` in the same commit (pre-commit-audit checks).
