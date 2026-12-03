# Requirements Document

## Introduction

**Purpose.** Run the rules engine (11 detectors), the Family Duty matcher, the FX reference service, the actions engine, Pledged/Confirmed rescue, and the Demo Village data. The Demo Village data doubles as an integration test.
**Sources:** Part 2 §6 (engine; copy §6.22 EARS verbatim), §7 (FX), §8 (actions), §10 (Demo Village); Part 1 §3 (roster, banish actions per spirit).

## Requirements



### Requirement 1: Detection

WHEN transactions are committed, THE SYSTEM SHALL run the 11 detectors (`currency-vampire`, `madam-debit-debit`, `midnight-spender`, `kobo-termites`, `fake-alert-ghost`, `mr-all-of-you`, `bush-baby`, `bunk-shaker`, `harmattan-haze`, `odds-whisperer`, `echo-debit`) and produce spirit instances with:

  - `monthlyCostMinor` and `yearlyCostMinor`
  - confidence
  - evidence transaction ids
  - slots for every message line
  - at least one banish action

### Requirement 2: Determinism and attribution

  1. WHEN the engine runs on the same input in any order, THE SYSTEM SHALL return identical output.
  2. THE SYSTEM SHALL attribute each transaction amount to at most one spirit.

### Requirement 3: Family Duty

  1. WHEN an EUR/GBP/USD outflow is followed 0–3 days later by an NGN inflow within ±15% of the reference-rate conversion, THE SYSTEM SHALL suggest a Family Duty pair for the user to confirm or reject.
  2. WHEN a pair is confirmed, THE SYSTEM SHALL exclude its principal from every spirit and count only the FX loss in the Currency Vampire.
  3. IF a remittance has no matching NGN side, THEN THE SYSTEM SHALL ask "How much did Mama receive?", using the recipient label from the profile.

### Requirement 4: Midnight by transaction time

  1. THE SYSTEM SHALL classify Midnight Spender evidence by the transaction's local time between 23:00 and 04:00, never by scan time.
  2. IF fewer than 20% of outflows carry a time of day, THEN THE SYSTEM SHALL NOT create the instance and SHALL show the coverage note.

### Requirement 5: Fees as data

THE SYSTEM SHALL detect bank fees only through `src/data/fees.*.json` rules carrying `lastVerified` and `sourceUrl`, and SHALL label them "reference".


### Requirement 6: FX reference

  1. THE SYSTEM SHALL fetch reference rates from Frankfurter through `/api/fx`, cache them, and fall back to the committed snapshot with a "snapshot, {date}" label.
  2. THE SYSTEM SHALL never show an FX rate without the label "reference rate".

### Requirement 7: Actions

WHEN the user banishes a spirit, THE SYSTEM SHALL offer that spirit's actions (Part 1 §3):

  - cancel guide (the 42 guides of Part 2 §8.1)
  - dispute letter
  - curfew
  - spending cap
  - `.ics` reminder
  - cheaper-corridor hint
  - repayment-order planner
  - bundle hint

  Each action SHALL run only after a confirm tap.

### Requirement 8: Rescue

  1. WHEN an action is confirmed, THE SYSTEM SHALL record a Pledge of the spirit's baseline monthly cost.
  2. WHEN a later upload covers the period after the pledge and the spirit is absent, THE SYSTEM SHALL record a Confirmation equal to the baseline.
  3. The confirmed total SHALL never decrease.

### Requirement 9: Triage

  1. WHEN the user marks an instance Keep, THE SYSTEM SHALL exclude it from the Village People total within the same render.
  2. "Not sure" SHALL keep it counted but flagged.

### Requirement 10: Goals

THE SYSTEM SHALL compute, for each spirit and goal, the delay in weeks the spirit causes. The delay SHALL be ≥ 0, monotonic in cost, and 0 when the goal is met.


### Requirement 11: Income

WHEN salary or remittance inflow is detected, THE SYSTEM SHALL emit an income event (the "palm scratch" toast) and SHALL never treat income as a spirit.


### Requirement 12: Demo integrity

WHEN `npm run demo:build -- --check` runs, THE SYSTEM SHALL re-run the real pipeline and engine on the demo files and fail if the output differs from `public/demo/demo-snapshot.json`.
