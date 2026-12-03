# Requirements Document

## Introduction

**Purpose.** Three languages from day one, a first-launch language choice, and parity enforcement.
**Sources:** Part 1 §5.1 (language picker presentation), §8 (copy deck); Part 2 §9.2 (`i18n/messages.test.ts`).

## Requirements



### Requirement 1: Choice

  1. WHEN the app is opened for the first time, THE SYSTEM SHALL ask the user to choose English, Naija Pidgin or Português (Portugal) before any other screen.
  2. WHEN the user changes the language in Settings or the TopBar menu, THE SYSTEM SHALL re-render all UI, spirit names, Maigadi lines, guides, letters and the privacy notice in that language without losing state.
  3. THE SYSTEM SHALL persist the choice in the `NEXT_LOCALE` cookie and Dexie `settings.locale`, and SHALL set `<html lang>` to `en`, `pcm` or `pt-PT`.

### Requirement 2: Completeness

  1. THE SYSTEM SHALL render every user-facing string from `messages/{en,pcm,pt-PT}.json`.
  2. IF the three files differ in key sets or in ICU slot names for any key, THEN `npm run check:i18n` SHALL fail.
  3. IF a pt-PT string contains a Brazilian-only form from the deny list, THEN `npm run check:i18n` SHALL fail.
  4. IF any spirit `line` message contains a digit outside a `{slot}`, THEN the i18n test SHALL fail, except the fixed per-currency reference copy that Part 1 §3.2 allows in `spirits.kobo-termites.line.NGN` and `spirits.bush-baby.line.NGN`/`.EUR` (listed in an explicit allowlist inside `check-i18n.ts`).

### Requirement 3: Formatting

THE SYSTEM SHALL format money, dates and numbers with `Intl` for `en-NG` (`en` and `pcm`) or `pt-PT`, with the currency of the amount, never hard-coded symbols.


### Requirement 4: AI language

WHEN Maigadi or the Elders answer, THE SYSTEM SHALL answer in the active locale.


### Requirement 5: Native review

THE SYSTEM SHALL mark strings that need native-speaker review in `messages/_meta.json`, and the `copy-review` hook SHALL list them after any message-file change.


### Requirement 6: Extensibility

WHERE a new locale file and one entry in `src/i18n/locales.ts` are added, THE SYSTEM SHALL offer that language with no other code change.
