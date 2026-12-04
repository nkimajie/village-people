# Design Document

**Sources:** Part 1 §5.1 (language picker presentation), §8 (copy deck); Part 2 §9.2 (`i18n/messages.test.ts`).

## Design notes

- next-intl 4 "App Router without i18n routing". `src/i18n/request.ts` reads the cookie, and `src/i18n/setLocale.ts` is the server action.
- Message namespaces: `app`, `nav`, `lang`, `privacy`, `onboarding`, `offering`, `scribe`, `scan`, `load`, `village`, `hud`, `triage`, `state`, `fd`, `sheet`, `spirits.<id>`, `banish`, `cancelGuides.<id>`, `letters.<type>`, `exportSteps.<bankId>`, `alertSwitch.<bankId>`, `ics`, `rescued`, `chat`, `consent`, `byok`, `report`, `elders`, `onboard`, `onb`, `tone`, `calm`, `tales`, `tale`, `proverb`, `goals`, `history`, `set`, `burn`, `priv`, `knock`, `gate`, `file`, `scanned`, `err`, `ok`, `empty`, `egg`, `demo`, `fx`, `sound`, `still`, `a11y`, `share`, `about`, `404`, `reason`, `coverage`, `letter`, `vision`.
- In test mode, the next-intl `onError` throws on a missing key, so e2e catches it.


## Decisions made during build

- `messages/_meta.json` uses the canonical BUILD.md §0 shape `{ "<key>": { needsNativeReview, note } }` plus a `locales` array, because Part 1 §8.1 flags both pcm and pt-PT for the same key.
- ICU slot parity is enforced for every key, so lines from Part 1 §3.2 were aligned where the languages had different slots: the Pidgin Fake Alert Ghost line gained `({unmatched_count})`; the English and pt-PT Midnight Spender lines spell out "eleven at night"/"four in the morning" instead of digits, which keeps the no-digits rule for spirit lines.
- Per-currency spirit lines are objects: `spirits.kobo-termites.line.{NGN,default}` and `spirits.bush-baby.line.{NGN,EUR,default}`. Every other spirit `line` is a string.
- Action message keys use the BanishKind. The "send monthly" pledge of the Currency Vampire (`corridor-hint` with `batch: true`) uses `actions.corridor-hint-batch`. Reminder presets share `actions.reminder` per spirit, because each spirit has one preset. The Odds Whisperer support link is `spirits.odds-whisperer.helpline`, since it is not a BanishKind.
- Roast lines exist for every spirit except `odds-whisperer` and `bunk-shaker`.
- i18n task 7 needs Dexie `settings.locale` before the ingestion spec creates the full schema. `src/db/db.ts` therefore starts with the `settings` and `meta` tables in version 1, and ingestion task 4 adds the other tables to the same version-1 block. Nothing has shipped yet, so no migration is needed.
- The language switch keeps the cookie as the source of truth for rendering. When IndexedDB is blocked, the Dexie write fails with a console warning and the switch still completes.
