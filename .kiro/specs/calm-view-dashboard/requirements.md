# Requirements Document

## Introduction

**Purpose.** A plain, fast and fully equivalent dashboard for people who just want numbers.
**Sources:** Part 1 §5.12; Part 1 §4.2.2 (Day Ledger palette).

## Requirements



### Requirement 1: Parity

THE SYSTEM SHALL show on `/calm` the same totals, spirit costs, Family Duty pairs, Money Rescued and transactions as the Village, computed from the same engine output. The e2e test SHALL assert equality with the HUD.


### Requirement 2: Lightweight

THE SYSTEM SHALL load no GSAP, no canvas engine and no three.js on `/calm`. The bundle check SHALL enforce this.


### Requirement 3: Toggle

  1. WHEN the user toggles between Calm and Village, THE SYSTEM SHALL keep state, animate with a View Transition (a crossfade under reduced motion), and persist `settings.defaultView`.
  2. The light Day Ledger palette SHALL be the default, and a Calm Dark variant SHALL be available.

### Requirement 4: Same actions

THE SYSTEM SHALL offer Keep / Banish / Not sure and every banish action from Calm view, with the same confirm cards, without the spooky ritual. It SHALL show a simple success state.


### Requirement 5: Readable charts

THE SYSTEM SHALL label every chart bar directly with text, and SHALL not rely on colour or legends alone.
