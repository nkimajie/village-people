# Implementation Plan

- [ ] 1. `src/features/tales/buildTale.ts` (facts → page slot bags; property: every slot filled, no digits in the narrative) and the Dexie `tales` cache.
- [ ] 2. Narrate integration (kind `tale`) with the template fallback, plus the pre-rendered demo tale (`/tales/demo`).
- [ ] 3. The shelf `/tales` and the riddle mini-game (6 riddles × 3 locales in messages).
- [ ] 4. Book UI `/tales/[month]`:
     - the Hammered Relief cover
     - parchment pages
     - Kobo Dots endpapers
     - spirit art per page
     - children-around-the-fire vignette (abstract)
     - the refrain page with the 4-note drum motif (when sound is on)
- [ ] 5. The page-flip engine (CSS 3D, Motion drag → `rotateY`, shading overlay, keyboard, buttons, "Read as list", reduced-motion crossfade) with unit and e2e tests.
- [ ] 6. The share card `src/share/renderCard.ts`: Canvas2D, in-memory SVG rasterisation, the font load wait, both sizes, and the amounts toggle. Golden-image Playwright tests `tests/fixtures/golden/share-card-*.png`, with a ≤ 0.5% pixel-diff tolerance fixed in config.
- [ ] 7. Share and download flow, and the e2e test.
