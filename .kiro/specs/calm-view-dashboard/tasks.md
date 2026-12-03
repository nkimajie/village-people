# Implementation Plan

- [ ] 1. The Calm theme tokens (Day Ledger and Calm Dark) and theme switching on `/calm`.
- [ ] 2. Cards: totals, ranked spirit bars (emblem icons, monthly and yearly), Family Duty table, category stacked bar, Money Rescued, recent transactions (virtualised list, filters by account, category and spirit).
- [ ] 3. Hand-rolled SVG charts `src/features/calm/charts/*` (≤ 40 KB gz total), with tests.
- [ ] 4. The Calm actions path reusing `ConfirmActionCard` and `src/actions/*`.
- [ ] 5. The View Transition bridge (the totals card morphs into the HUD) with its fallback.
- [ ] 6. `tests/e2e/calm-view.spec.ts` (parity, toggle, persistence), the axe pass, and the bundle assertion.
