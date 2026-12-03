# Requirements Document

## Introduction

**Purpose.** The Costume Contest showpiece: the design system, the app shell, and every spooky screen except onboarding/chat, Calm and Tales.
**Sources:**
- Part 1 §4 (design system, all subsections)
- Part 1 §5.0–5.10 (shell, language picker, privacy promise, Offering, Scribe, scan ritual, Village, spirit detail, banish, Money Rescued)
- Part 1 §5.14–5.18 (goals, history, settings, shared states, 404)
- Part 1 §6 (audio and haptics), §7 (a11y, budgets, tiers)
- Copy every "Acceptance criteria" list in those sections into `requirements.md`.

## Requirements



### Requirement 1: Meaningful spookiness

  1. THE SYSTEM SHALL size each spirit by `clamp(0.6, 0.6 + 1.4·√(cost/maxCost), 2.0)`.
  2. THE SYSTEM SHALL make new spirits glow, banished spirits fade, and low-confidence spirits (< 0.8) flicker with a dashed aura.
  3. THE SYSTEM SHALL keep totals visible as plain text at all times.

### Requirement 2: Scan any time

  1. WHEN the user taps "Wake the Village" at any hour, THE SYSTEM SHALL run the ritual (knock → "NEPA don take light!" → hold 1.2 s → spirits emerge smallest to largest with title cards → Maigadi steps in) driven by real parsing and detection progress.
  2. THE SYSTEM SHALL let the user skip it with tap, Esc, Space or the Skip button.

### Requirement 3: Lantern

  1. WHILE the Village is shown, THE SYSTEM SHALL reveal the top 3 transactions of each spirit under the lantern, controlled by pointer, touch-drag, focus or arrow keys.
  2. THE SYSTEM SHALL list the same items in "What the lantern found" and the list view.

### Requirement 4: Triage and banish

  1. WHEN the user chooses Banish, THE SYSTEM SHALL show the spirit's actions, require a confirm (press-and-hold or the "Banish now" button), then play the banish ritual with "UP NEPA!", record the Pledge, and count up Money Rescued.
  2. Keep and Not sure SHALL update totals in the same render.

### Requirement 5: Accessibility

  1. THE SYSTEM SHALL meet WCAG 2.2 AA: text contrast, keyboard operation of every spirit and gesture, visible focus, reduced-motion behaviour, no flashes above 3 per second, and audio off by default.
  2. Axe SHALL report 0 violations on every route.

### Requirement 6: Performance

THE SYSTEM SHALL select the Full, Standard or Lite tier automatically, honour `?lite=1` and the Settings override, step down on low FPS, and meet the Part 1 §7.2 budgets.


### Requirement 7: Sound

THE SYSTEM SHALL start muted, create audio only after a user gesture on the sound toggle, and keep the "Sound: off/on" toggle visible on every screen.


### Requirement 8: Calm escape

WHEN the user toggles Calm view from any screen, THE SYSTEM SHALL navigate to `/calm` and remember the choice.
