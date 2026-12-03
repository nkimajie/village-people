# Design Document

**Sources:** Part 2 §6 (engine; copy §6.22 EARS verbatim), §7 (FX), §8 (actions), §10 (Demo Village); Part 1 §3 (roster, banish actions per spirit).

## Design notes

- Follow Part 2 §6–§8 and §10.
- `src/spirits/roster.ts` maps each id to:
  - message keys
  - aura colour
  - archetype component name
  - its banish actions
  - `roastAllowed` (false for `odds-whisperer` and `bunk-shaker`)
- `src/actions/*` are pure functions that return data: guide steps, letter text through message keys and slots, ICS string, cap and curfew records. The UI executes them after confirmation.


## Decisions made during build

_(none yet)_
