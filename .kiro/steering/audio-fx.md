---
inclusion: fileMatch
fileMatchPattern: ["src/fx-visual/audio/**", "src/fx-visual/haptics.ts", "tests/unit/audio/**"]
---
# Audio and haptics (see docs/BUILD.md Part 1 §6)

- Zero audio files. Every sound is synthesised with Web Audio recipes in `src/fx-visual/audio/recipes/*.ts`, each a pure `(ctx, out, t0, opts) => stop()` function.
- Muted by default. The AudioContext (shared via `Howler.ctx`) is created/resumed only inside a user gesture (the sound toggle, or Wake the Village when sound is already on). Preference stored in Dexie settings.
- Mixer: sources → buses (ambience .35 | sfx .7 | ui .5) → DynamicsCompressor (threshold −18, ratio 4) → master → destination. Ambience ducks 6 dB for 600 ms under stings.
- On `visibilitychange` hidden: ramp master to 0 in 300 ms and suspend; resume on visible only if sound is on. Feature-detect `navigator.audioSession` and set `type="ambient"`.
- Recipes: talking drum, ogene, crickets, owl hoot, harmattan wind, fire crackle, heartbeat, whispers (never intelligible words), coin clink, banish whoosh, UP NEPA cheer (synthesised crowd swell + bell), heel clicks, slurp, termite crunch, bed springs, baby whimper (soft, stops when looked at), stadium murmur, page rustle, UI tick, error blips.
- Tests: each recipe renders in `OfflineAudioContext` (or a deterministic test double where unavailable in jsdom/node) to non-silence with peak ≤ −1 dBFS.
- Sound never carries essential information.
- Haptics: `haptic(name)` only when `settings.haptics` is on and there was user activation; Android `navigator.vibrate`; iOS `ios-haptics` single tick (try/catch, feature-detect). Patterns: tap 10; emerge [15,30,15]; possess 8; holdTick 5; banish [30,40,60]; error [50,30,50]; pageFlip 6. Never continuous, never on scroll.
