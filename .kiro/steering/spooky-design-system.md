---
inclusion: fileMatch
fileMatchPattern: ["src/design/**", "src/scene/**", "src/fx-visual/**", "src/features/**", "src/app/**/*.tsx", "src/app/globals.css", "tests/design/**", "tests/e2e/**"]
---
# "Moonlight Compound" design system (see docs/BUILD.md Part 1 §4, §7)

Thesis: Nollywood-horror poster drama, painted with an adire-indigo night and harmattan dust, lit by one kerosene lantern. No pumpkins, skulls or green slime.

Principles
1. Spooky carries meaning: size = monthly cost (`scale = clamp(0.6, 0.6 + 1.4·√(cost/maxCost), 2.0)`, area ∝ cost), glow = new, fade = banished, flicker = confidence < 0.8. Totals are always readable in plain text.
2. One light source: moon (cool) + lantern (warm). Amber = you/Maigadi/action; kola red = money leaving; indigo = world; ghost green = rescued.
3. Readable first: WCAG AA (4.5:1 body, 3:1 large ≥ 24px or bold ≥ 18.66px). Text NEVER sits in fog, under the lantern mask or on particles; text surfaces are solid or ≥ 88% opaque. Never colour alone (signs, arrows, labels).
4. Respectful folklore (cultural-guardrails.md).
5. Phone first: tiers Full / Standard / Lite (`src/fx-visual/tier.ts`), `?lite=1`, FPS governor; Calm view renders no scene.
6. Code-made art only: SVG, CSS, Canvas 2D, GLSL in the repo. No stock images, no AI bitmaps, no icon fonts, no audio files.
7. Quiet by default: muted, visible "Sound: off/on" toggle; reduced motion respected everywhere; "Still village" toggle stops loops.

Tokens: `src/design/tokens.ts` is the single source; `scripts/build-tokens.ts` generates the `@theme` block and `tokens.json`. Use semantic tokens (`--fg`, `--bg`, `--accent`, `--danger`, `--success`, `--focus`, `--outflow`, `--inflow`, `--fx`) in components.

Type: Grenze Gotisch (display, ≥ 28 px, at most one line per viewport), Fraunces (story/Maigadi), Inter (UI, all amounts with tabular-nums), IBM Plex Mono (ledger). `next/font/google` subsets `latin`, `latin-ext`, `vietnamese`; fallback stack names Inter next. `check:glyphs` must find ₦ € £.

Motion: durations instant 80 / fast 160 / base 280 / slow 520 / ritual 900 / epic 4200 (Full; 2400 Standard; 600 Lite/reduced motion) / breath 4200 ms; one hero animation at a time; anything > 2.4 s is skippable (tap, Esc, Space, Skip button); reduced motion → opacity fades ≤ 200 ms, no parallax/particles/flicker, page flip → crossfade, glitch → static colour shift; ≤ 3 flashes/s and flashes < 25% viewport.

Interaction: every drag/hold/lantern gesture has a tap and keyboard equivalent; targets ≥ 44×44; visible focus ring 2 px palm-300 + offset; after the cinematic focus moves to the spirits heading; spirits are `<button>`s with `aria-label="{name}: {monthly} a month, {status}"`; "See spirits as a list" is always available.

Performance budgets (CI): first-load JS `/` ≤ 170 KB gz; village chunk ≤ 140 KB gz extra; three/R3F ≤ 220 KB gz lazy, Full only; LCP < 2.5 s, INP < 200 ms, CLS < 0.05 (Moto G Power profile); ≤ 1 WebGL canvas; ≤ 1 animated SVG filter; ≤ 1,500 live SVG path nodes; all rAF loops pause when hidden, off-screen or a sheet is open; hot paths write CSS vars/refs, never React state.

Every new component appears on `/design` in every state.
