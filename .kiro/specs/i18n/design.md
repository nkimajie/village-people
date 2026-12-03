# Design Document

**Sources:** Part 1 §5.1 (language picker presentation), §8 (copy deck); Part 2 §9.2 (`i18n/messages.test.ts`).

## Design notes

- next-intl 4 "App Router without i18n routing". `src/i18n/request.ts` reads the cookie, and `src/i18n/setLocale.ts` is the server action.
- Message namespaces: `app`, `nav`, `lang`, `privacy`, `onboarding`, `offering`, `scribe`, `scan`, `load`, `village`, `hud`, `triage`, `state`, `fd`, `sheet`, `spirits.<id>`, `banish`, `cancelGuides.<id>`, `letters.<type>`, `exportSteps.<bankId>`, `alertSwitch.<bankId>`, `ics`, `rescued`, `chat`, `consent`, `byok`, `report`, `elders`, `onboard`, `onb`, `tone`, `calm`, `tales`, `tale`, `proverb`, `goals`, `history`, `set`, `burn`, `priv`, `knock`, `gate`, `file`, `scanned`, `err`, `ok`, `empty`, `egg`, `demo`, `fx`, `sound`, `still`, `a11y`, `share`, `about`, `404`, `reason`, `coverage`, `letter`, `vision`.
- In test mode, the next-intl `onError` throws on a missing key, so e2e catches it.


## Decisions made during build

_(none yet)_
