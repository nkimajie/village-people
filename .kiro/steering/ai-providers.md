---
inclusion: fileMatch
fileMatchPattern: ["src/server/**", "src/app/api/**", "src/ai/**", "src/privacy/**", "tests/**/ai/**", "tests/**/server/**", "tests/**/privacy/**", ".env.example"]
---
# AI providers (see docs/BUILD.md Part 3)

- Provider-agnostic via AI SDK 7 (`src/server/ai/registry.ts`, `PROVIDER_FACTORIES` for anthropic, openai, google, bedrock, openrouter). Code asks for a ROLE (`fast`, `extract`, `vision`), never a model id.
- Chains from env: `AI_CHAIN_FAST`, `AI_CHAIN_EXTRACT`, `AI_CHAIN_VISION` = comma-separated `provider:model[|options]` links (grammar in Part 3 §1.3). Default for every role = `anthropic:claude-haiku-5-5|effort=low` ($0.10 in / $0.50 out per 1M tokens under 100K-token prompts), `providerOptions.anthropic.effort = "low"`, `maxOutputTokens: 500` for chat. Never send `temperature`/`topP` to Haiku 5.5.
- Adding a provider = install its `@ai-sdk/*` package + one entry in `PROVIDER_FACTORIES` (`src/server/ai/registry.ts`) + its env key in `env.ts` and `.env.example`; no other code changes.
- Failover to the next link on: no first chunk in 8 s (`timeout.firstChunkMs`), 429, 5xx, auth error, insufficient credit, refusal, Zod failure of structured output, `finishReason = length` with no text. After the last link: deterministic "Elders answer" templates. The router ALWAYS returns a valid result (property-tested).
- Spend protection (the builder funds $10 with auto-reload OFF; all 17 layers of Part 3 §2.1): daily output-token cap `AI_DAILY_TOKEN_CAP` (400000), daily input-token cap `AI_DAILY_INPUT_TOKEN_CAP` (4000000), daily USD cap `AI_DAILY_USD_CAP` (0.15) and lifetime cap `AI_TOTAL_BUDGET_USD` (9.50), all reserve-then-settle in Redis from the price table in `src/server/ai/prices.ts`; per-IP rate limits (chat 30/h and 120/day, extract 20/h, narrate 20/h, vision 5/h, global burst 40/min); `maxOutputTokens` per task; server-built prompts only (client sends facts, never prompt text); off-topic → Elders; kill switch `AI_DISABLED`. When a cap is hit → `err.ai_cap` + Elders answer.
- BYOK: `x-user-provider` + `x-user-model` + `x-user-key` headers; a single user link for that request (no server-funded fallthrough); bypasses the global spend caps but keeps per-IP limits at 2×; never logged.
- Fact slots (`src/ai/shared/slots.ts`): the model writes `{{slot_name}}` and never sees the values; code fills values with `Intl.NumberFormat`. Any currency-adjacent, percentage, ≥ 3-digit or decimal number in model text that cannot be repaired to a known slot → Elders answer (P-NODIGIT).
- The response carries `x-ai-model` / message metadata `{ provider, model, fallback }` for the model badge ("Answered by Claude Haiku 5.5" / "The Elders answer").
- Failover drill (demo): header `x-failover-drill: 1` makes the router treat link 1 as a 503, ONLY when env `AI_FAILOVER_DRILL=on`.
- Keys only in Vercel env vars, read via `src/server/env.ts`. Never `NEXT_PUBLIC_*`. Never Kiro credentials.
- Reply language = the user's chosen locale (en / pcm / pt-PT); tone rules from the profile; persona and guardrails verbatim from Part 3.
