# Requirements Document

## Introduction

**Purpose.** Turn any statement into normalised, reconciled, de-duplicated transactions on the device.
**Sources:** Part 2 §4 (data model, Dexie), §5 (pipeline), §9.2–9.4 (tests and specimens); Part 1 §5.4–5.5 (Offering and Scribe behaviour, for the client RPC contract only. The UI is built in `village-ui`).

## Requirements



### Requirement 1: Formats

WHEN a user adds files, THE SYSTEM SHALL accept PDF (text layer, password-protected, scanned), Excel (`.xlsx`, `.xls`, HTML saved as `.xls`), CSV (any delimiter or encoding) and pasted SMS/email alerts, several at once, detecting the format from the file's bytes and not its extension.


### Requirement 2: Local only

THE SYSTEM SHALL parse every file inside a Web Worker on the device, and SHALL NOT transmit raw file bytes, PDF passwords or full transaction lists over the network.


### Requirement 3: Password

  1. WHEN a PDF is password-protected, THE SYSTEM SHALL request the password.
  2. IF the password is wrong, THEN THE SYSTEM SHALL report "incorrect" and allow retry.
  3. THE SYSTEM SHALL NOT store the password anywhere.

### Requirement 4: Scanned

WHEN a PDF page has fewer than 10 text items, THE SYSTEM SHALL classify it as scanned and SHALL offer bank export instructions or an explicit, honestly labelled opt-in to send at most 5 page images (≤ 4 MB total) to the AI provider, with resulting confidence capped at 0.7.


### Requirement 5: Banks

THE SYSTEM SHALL parse the Tier A layouts of GTBank, Access, Zenith, UBA, First Bank, OPay, Moniepoint, Kuda, PalmPay, Revolut, Wise, Monzo, N26, Millennium BCP and CGD with detect score ≥ 0.85 against their synthetic specimens, and SHALL fall back to Tier B, then Tier C (only with AI consent), then Tier D manual mapping.


### Requirement 6: Accuracy

  1. THE SYSTEM SHALL represent amounts as integer minor units.
  2. THE SYSTEM SHALL infer day/month order once per statement.
  3. THE SYSTEM SHALL reconcile running balances, trying both row orders before a debit/credit swap.

### Requirement 7: Review

IF statement confidence is below 0.95, THEN THE SYSTEM SHALL open the Village Scribe review with the uncertain rows and columns highlighted, and SHALL save the user's mapping as a recipe that is reused for the same layout fingerprint.


### Requirement 8: Dedupe

WHEN overlapping statements of the same account are added in any order, THE SYSTEM SHALL store each transaction exactly once.


### Requirement 9: Speed

WHEN a 30-page text-layer PDF is parsed on a mid-range phone profile, THE SYSTEM SHALL finish within 20 seconds, emitting page-level progress events. This leaves the remaining 10 s of the north-star budget for detection and reveal.


### Requirement 10: Alerts

WHEN alerts are pasted, THE SYSTEM SHALL extract amount, direction, date, balance and bank for each recognised pattern, keep unrecognised alerts for the AI SMS fallback (with consent) or manual entry, and feed every alert to the Fake Alert Ghost matcher.
