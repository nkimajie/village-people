# Implementation Plan

- [ ] 1. Demo entry points:
     - the button on `/` (after the language pick) and on `/offering`
     - `?demo=1` handling
     - the demo banner and "Leave demo"
     - the `DbProvider` switch
     - copying locale, sound and motion settings into the demo db
     Add `tests/e2e/demo-village.spec.ts`.
- [ ] 2. `tests/e2e/north-star.spec.ts` (R3). Generate the 30-page specimen with `make-specimens`.
- [ ] 3. Screenshots: use Chrome DevTools MCP (or Playwright when MCP is unavailable in CI) to capture `docs/screenshots/` at 412×915 and 1440×900:
     - language picker
     - Offering
     - scan ritual mid-way
     - Village
     - spirit detail
     - banish seal
     - Maigadi chat in Pidgin
     - Calm view
     - Tales page
     - share card
     - settings Burn
     Also record GIFs with Playwright video → `scripts/to-gif.mjs`, which converts frames to an animated GIF in pure JS with `gifenc` (pinned exactly), ≤ 4 MB each. The GIFs are `docs/gifs/wake.gif`, `banish.gif`, `lantern.gif` and `tales.gif`.
- [ ] 4. `docs/architecture.svg`: a hand-written SVG data-flow diagram (device / Vercel / Upstash / providers / Frankfurter), with no raw-file arrow leaving the device.
- [ ] 5. README.md complete per §7. `npm run kiro:stats` fills the table. `haunt-the-readme` keeps it in sync.
- [ ] 6. `docs/SUBMISSION.md` (§8.1, filled with real numbers and URLs) and `docs/VIDEO.md` (§8.2).
- [ ] 7. Final verification phase (§1.10) in full, including the Next 16.5.x attempt.
- [ ] 8. Production deploy, then the smoke test against the live URL. Confirm that the env vars are set (`vercel env ls`, names only), and that `AI_DAILY_USD_CAP` and `AI_DAILY_TOKEN_CAP` are set.
- [ ] 9. The definition-of-done checklist (§9), with evidence written into `PROGRESS.md`.
