# Requirements Document

## Introduction

**Purpose.** Judges get the full experience in one tap. Then every deliverable is produced, verified and shipped.
**Sources:** Part 2 §10 (Demo Village); this part §1.10, §6–§9.

## Requirements



### Requirement 1: One-tap demo

  1. WHEN a judge taps "Try the Demo Village" on `/` or `/offering`, THE SYSTEM SHALL run the real pipeline on the four demo files (supplying the PDF password automatically) and play the full scan ritual.
  2. WHEN `/village?demo=1` is opened, THE SYSTEM SHALL render the finished demo village directly from the snapshot.

### Requirement 2: Isolation

  1. WHILE demo mode is active, THE SYSTEM SHALL show the "Demo Village — fictional data" banner with "Leave demo", and SHALL never read or write the user's own database.
  2. WHEN the user leaves, THE SYSTEM SHALL delete the demo database.

### Requirement 3: North-star proof

WHEN `tests/e2e/north-star.spec.ts` runs on `mobile-chrome` with the 30-page specimen PDF plus a Revolut-layout CSV, THE SYSTEM SHALL show every expected spirit with a monthly cost and a banish action within 30 seconds of the drop, and the recorded requests SHALL contain no file bytes.


### Requirement 4: Live and healthy

  1. THE SYSTEM SHALL be deployed on Vercel production at a public URL that passes `tests/smoke/live.spec.ts`: `/` loads, `/village?demo=1` renders spirits, `/api/health` is ok, and `/api/fx` responds.
  2. The daily health workflow SHALL keep running through 29 January 2027.

### Requirement 5: Deliverables

THE SYSTEM SHALL include all of these:

  - README.md (§7) with an accurate Kiro table
  - `docs/SUBMISSION.md` (§8.1 write-up)
  - `docs/VIDEO.md` (§8.2 script and shot list)
  - `docs/architecture.svg`
  - `docs/screenshots/*`
  - an MIT LICENSE
  - the committed `.kiro/` folder
