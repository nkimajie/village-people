# Requirements Document

## Introduction

**Purpose.** A provider-agnostic AI layer that cannot overspend and never breaks.
**Sources:** Part 3 entirely (router, chains, prompts, templates, fact slots, spend); Part 2 §1.5 (route contracts), §1.7 (env); this part's `ai-providers.md`.

## Requirements



### Requirement 1: Roles and chains

  1. THE SYSTEM SHALL resolve models by role (`fast`, `extract`, `vision`) from `AI_CHAIN_*` env vars of the form `provider:model[,provider:model…]`, supporting Anthropic, OpenAI, Google Gemini, OpenRouter and Amazon Bedrock.
  2. Adding a provider SHALL require only a registry entry and an env key.

### Requirement 2: Failover

  1. WHEN a link produces no first chunk within 8 s, returns 429/5xx, fails auth, reports insufficient credit, refuses, fails schema validation, or ends with `length` and no text, THE SYSTEM SHALL try the next link.
  2. WHEN all links fail, THE SYSTEM SHALL answer with the deterministic Elders template.

### Requirement 3: Always valid

THE SYSTEM SHALL return, for every request, either a schema-valid model result or a schema-valid template result, together with `{ provider, model, fallback }` metadata.


### Requirement 4: Spend protection

  1. THE SYSTEM SHALL enforce `maxOutputTokens` per task (chat 500, Part 3 §2.4), effort "low" for Haiku 5.5, global daily output-token, input-token and USD caps and the lifetime budget, all computed from `src/server/ai/prices.ts`, and per-IP rate limits (chat 30/h and 120/day, extract 20/h, vision 5/h, narrate 20/h, global burst 40/min).
  2. IF a cap is reached, THEN THE SYSTEM SHALL return the Elders answer with `err.ai_cap` and SHALL NOT call any provider.

### Requirement 5: Prompt ownership

THE SYSTEM SHALL build every prompt on the server from templates and typed facts. IF a request carries free-form prompt text other than the user's chat message, THEN THE SYSTEM SHALL reject it with 400.


### Requirement 6: Fact slots

  1. THE SYSTEM SHALL fill every number in an AI reply from code-computed facts.
  2. IF model text contains a digit outside allowed tokens, THEN THE SYSTEM SHALL replace that reply with the template for the same intent.

### Requirement 7: BYOK

WHERE valid `x-user-provider`, `x-user-model` and `x-user-key` headers are present, THE SYSTEM SHALL use only that key for that request (no server-funded fallthrough), SHALL skip the global spend caps, and SHALL still apply the per-IP limiter at 2× the normal values.


### Requirement 8: Failover drill

WHERE `AI_FAILOVER_DRILL=on` and the request carries `x-failover-drill: 1`, THE SYSTEM SHALL treat the first link as unavailable (503), so the failover can be demonstrated live.


### Requirement 9: Health

WHEN `/api/health?deep=1` is called with the bearer `HEALTH_TOKEN`, THE SYSTEM SHALL report each link's reachability with a 1-token probe, Redis status, today's spend and tokens, and the fallback rate. It SHALL cache the result for 10 minutes so probes cost under $0.001 a day.


### Requirement 10: Vision

WHEN the vision route receives ≤ 5 JPEG pages ≤ 4 MB total, THE SYSTEM SHALL return Zod-validated rows with confidence ≤ 0.7. It SHALL reject anything larger with 413.
