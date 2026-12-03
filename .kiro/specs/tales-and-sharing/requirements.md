# Requirements Document

## Introduction

**Purpose.** Tales by Moonlight, a 6-page monthly story book, plus the share card.
**Sources:** Part 1 §5.13 (shelf, riddles, book, page flip, share card); Part 3 (narrate tale slots and the template); research §5 (page templates, refrain, proverb bank) as encoded in Part 1's copy deck.

## Requirements



### Requirement 1: Book

  1. WHEN a month has at least one statement, THE SYSTEM SHALL generate a 6-page tale:
     - Cover
     - 1 The call ("Story, story!" → the user taps "Story!")
     - 2 Setting
     - 3 The villain (biggest spirit)
     - 4 The chorus (the fixed refrain plus the other spirits)
     - 5 The struggle and banishing (pledged and confirmed)
     - 6 The moral and closing (proverb, pourquoi ending, the "Kurunkus." closing with its tooltip)
  2. All amounts SHALL be code-filled slots, and the model SHALL write only narrative of ≤ 220 characters per page.

### Requirement 2: Fallback

IF AI is unavailable or not consented, THEN THE SYSTEM SHALL render the tale from the template narrative in the active locale.


### Requirement 3: Riddle

WHERE the riddle setting is on, THE SYSTEM SHALL show one of 6 money riddles per language before the cover, skippable.


### Requirement 4: Page flip

  1. THE SYSTEM SHALL turn pages by drag (release past 50% or flick > 400 px/s), tap, the ←/→/PageUp/PageDown keys, and the Previous/Next buttons.
  2. It SHALL offer "Read as list".
  3. It SHALL crossfade under reduced motion.
  4. Portrait phones SHALL show a single page, and landscape/desktop SHALL show spreads.

### Requirement 5: Share card

  1. WHEN the user taps Share, THE SYSTEM SHALL render a 1080×1350 (feed) or 1080×1920 (story) PNG on a Canvas2D renderer after fonts load, with amounts hidden unless the user turns on "Show amounts".
  2. It SHALL share through `navigator.share({ files })` when supported, otherwise download.

### Requirement 6: Roast limits

THE SYSTEM SHALL apply roast tone only to narrative text, never to the formula lines, and never to betting or loan spirits.
