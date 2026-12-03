---
inclusion: fileMatch
fileMatchPattern: ["src/money/**", "src/spirits/**", "src/fx/**", "src/actions/**", "src/ingest/normalise.ts", "src/ingest/reconcile.ts", "tests/**/money/**", "tests/pbt/**"]
---
# Money maths (see docs/BUILD.md Part 2 §4.1, §6)

- Money is `{ amountMinor: MinorUnits (safe integer, BigInt inside helpers), currency: CurrencyCode (ISO 4217) }` (Part 2 §4.1). Exponents: NGN 2, EUR 2, GBP 2, USD 2, and any currency per `src/money/currency.ts` table (exp 0 and 3 supported).
- NEVER use floating-point for amounts. No `parseFloat`, no `Number()` on amount strings, no `*` or `/` on identifiers ending in `Minor` outside `src/money` helpers (`mulRatio`, `divRound`, `allocate`, `convertMinor`). ESLint and `tests/arch/no-float-money.test.ts` enforce this.
- Rounding: banker's rounding (half-even) at the single point of conversion; `allocate()` distributes remainders so parts sum exactly to the total.
- Rates are rationals (`{num, den}` as integers) from `src/money/rational.ts`; FX conversion = `convertMinor(amount, rate)` once per transaction.
- Adding different currencies throws `CurrencyMismatchError`; totals across currencies are shown per currency or converted with a labelled reference rate.
- Monthly cost = observed cost over the analysed window normalised by `days/30.4375`; yearly = monthly × 12 (Part 2 §6.4).
- Formatting only at the edge: `formatMoney(m, locale)` via `Intl.NumberFormat` with `style:"currency"`, tabular nums in UI. The AI never formats or writes digits.
- Attribution: one transaction amount is claimed by at most one spirit (Part 2 §6.3).
- Property tests that must stay green: P-AMT, P-MONEY, P-ATTR, P-SCALE, P-FXPOS, P-RESCUE, P-GOAL.
