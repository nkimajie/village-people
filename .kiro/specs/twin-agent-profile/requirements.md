# Requirements Document

## Introduction

**Purpose.** Maigadi: the onboarding profile, the persona, chat with tools, confirm-card actions, and the Watch Report.
**Sources:** Part 3 (persona, tones, tools, prompts, Watch Report, profile schema); Part 1 §5.3 (onboarding), §5.11 (chat, consent drawer, rate-limit states).

## Requirements



### Requirement 1: Onboarding

  1. WHEN the user finishes the privacy promise, THE SYSTEM SHALL run onboarding with Maigadi: silhouette builder, watchman name (default "Maigadi"), occupation, how money comes in, country and currencies, family abroad and remittances, goals, weakest spending habit, tone (Gentle default, Straight-talk, Roast with confirm), and language confirmation.
  2. Every step SHALL be skippable and accept chips or free text.

### Requirement 2: Profile

  1. WHEN onboarding ends, THE SYSTEM SHALL build a Profile, through `/api/ai/extract` with structured output when consented and available, otherwise through the rules-based bucketing.
  2. THE SYSTEM SHALL show the "Na you be this?" card, where each item is editable, before saving to Dexie.

### Requirement 3: Persona

  1. THE SYSTEM SHALL keep Maigadi warm, a bit cheeky, never shaming, never religious, never blaming people.
  2. Replies SHALL be ≤ 80 words with at most one proposed action.
  3. Roast SHALL be opt-in and SHALL never apply to `odds-whisperer` or `bunk-shaker`.

### Requirement 4: Tools

  1. THE SYSTEM SHALL give Maigadi these read tools executed on the device: `query_transactions` (aggregates or ≤ 20 rows), `get_spirits`, `compute_fx_loss`, `project_yearly_cost`, `explain_charge`, `cancel_guide`, `draft_dispute_letter`.
  2. THE SYSTEM SHALL give Maigadi these action tools: `create_curfew`, `set_cap`, `set_goal`, `set_reminder`, `banish_spirit`.
  3. Every action tool SHALL render a confirm card and run only after the user taps Confirm.

### Requirement 5: Numbers

THE SYSTEM SHALL render every number in Maigadi's replies as a fact-slot chip filled by code.


### Requirement 6: Watch Report

WHEN a scan completes, THE SYSTEM SHALL produce a 3-line Watch Report plus one action chip, from the AI when available, otherwise from the Elders template, in the active locale and tone.


### Requirement 7: Rename everywhere

WHEN the user renames the watchman, THE SYSTEM SHALL use the new name in every screen, line, letter sign-off and tale.


### Requirement 8: Limits visible

WHEN rate-limited or capped, THE SYSTEM SHALL show the localised waiting message with the retry time, and the Elders answer.
