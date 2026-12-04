# Implementation Plan

- [x] 1. Install the next-intl wiring:
     - `src/i18n/locales.ts` (`["en","pcm","pt-PT"] as const`, display names, Intl locale map, `htmlLang`)
     - `request.ts`
     - `setLocale.ts`
     - the provider in the root layout
     - `<html lang>`
     Tests: cookie → locale; an unknown cookie falls back to `en`.
- [x] 2. `src/i18n/format.ts`: `formatMoney`, `formatDate`, `formatTime`, `formatPercent`, `formatRelativeMonth`. Unit tests in all three locales (`€1,234.56` vs `1234,56 €`, `₦` placement).
- [x] 3. Create the three message files with the full copy deck of Part 1 §8, and the Pidgin and pt-PT lines given there. Write pt-PT translations following the pt-PT style guide. Every key that Part 1 flags, every Yoruba/Hausa/Igbo phrase, all Pidgin and all pt-PT get `needsNativeReview` in `_meta.json`.
- [x] 4. Complete `scripts/check-i18n.ts`:
     - key parity
     - ICU slot parity (parse with `@formatjs/icu-messageformat-parser` if needed, pinned exactly; otherwise a tested regex parser)
     - pt-PT deny list
     - the digit rule for `spirits.*.line*`
     - `_meta.json` keys all exist
- [ ] 5. Add `tests/unit/i18n/messages.test.ts`, which mirrors the script with fixtures that fail.
- [ ] 6. Add the ESLint rule `no-literal-jsx-text` (local plugin in `eslint/rules/no-literal-jsx-text.js`) with its tests. Allowed: whitespace, punctuation-only strings and `aria-hidden` decorative glyph nodes.
- [ ] 7. Add the locale switch server action plus client state sync. Changing the locale updates Dexie `settings.locale` and refreshes the route.
- [ ] 8. Write `tests/e2e/locale-switch.spec.ts` (Part 2 §9.5 #15).
- [ ] 9. Add the scripts `scripts/new-locale.ts <code>`, which copies `en.json` with every value marked `needsNativeReview` (this proves extensibility), and `scripts/list-native-review.ts`, which prints the review list grouped by locale.
