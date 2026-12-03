# Requirements Document

## Introduction

**Purpose.** Enforce the privacy promise in code: redaction, consent, a single way out to the network, export, burn, and the privacy notice.
**Sources:** Part 3 (redaction internals, P1–P8, consent drawer contents); Part 2 §8.5 (export), §8.8 (burn); Part 1 §5.11.3 (consent drawer UI), §5.16.5–5.16.7 (data settings and notice). This part's `privacy.md` steering.

## Requirements



### Requirement 1: Egress

  1. THE SYSTEM SHALL send data to its own AI routes only through `src/ai/client/proxyClient.ts`.
  2. IF `assertNoPII` finds any remaining PII pattern in an outgoing payload, THEN THE SYSTEM SHALL send nothing and SHALL answer with the Elders template.

### Requirement 2: Redaction

WHEN redacted lines are prepared, THE SYSTEM SHALL replace emails, IBANs, Nigerian and Portuguese phone numbers, Luhn-valid card numbers, 10–11 digit runs, NIF, names after NIP/TRF markers, and the account holder's name with stable pseudonym tokens, and SHALL restore real values only on the device.


### Requirement 3: Consent

  1. WHEN the user first asks Maigadi anything or triggers an AI-assisted step, THE SYSTEM SHALL show "Wake Maigadi?" with the exact categories of data to be sent, and SHALL NOT send anything until the user accepts.
  2. THE SYSTEM SHALL let the user change consent at any time in "What Maigadi sees".

### Requirement 4: Vision honesty

WHEN the user opts in to scanned-page vision, THE SYSTEM SHALL state that full page images go to the named provider, and SHALL require a separate explicit toggle.


### Requirement 5: Export

WHEN the user taps "Take your bones with you", THE SYSTEM SHALL download a JSON file containing all their data. WHEN that file is imported into an empty village, THE SYSTEM SHALL restore identical spirits and totals.


### Requirement 6: Burn

WHEN the user confirms "Burn the Village" by typing the localised confirm word or the watchman's name, THE SYSTEM SHALL delete:

  - both Dexie databases
  - localStorage
  - sessionStorage (including BYOK keys)
  - Cache Storage
  - the service worker registration

  It SHALL then display "0 records remain" after verifying that the counts are zero.

### Requirement 7: BYOK

WHERE the user supplies their own provider key, THE SYSTEM SHALL keep it only in sessionStorage and send it in the request headers for one request at a time, and the server SHALL never log or persist it.


### Requirement 8: Notice

THE SYSTEM SHALL publish the privacy notice in en, pcm and pt-PT at `/privacy`. It covers the data flow, the AI providers, Upstash counters, retention, user rights and the controller contact (`PRIVACY_CONTACT` from env, shown publicly).


### Requirement 9: Injection

THE SYSTEM SHALL pass narrations to the model only inside the `<untrusted_transactions>` JSON field, each truncated to 40 characters after redaction, and SHALL never render model output as HTML.
