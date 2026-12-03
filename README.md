# Village People: Who Dey Chop My Money? 🏮

**Your village people no be person. Na charges, apps and habits.**

Drop any bank statement (PDF, Excel, CSV or pasted SMS alerts) and the village wakes up. Every money leak becomes a spirit sized by what it costs you each month. Maigadi, a lantern-carrying watchman twin, helps you banish them. There is no bank login, and the raw file never leaves your device.

Kiroween 2026 entry, Costume Contest category. The full build document is [docs/BUILD.md](docs/BUILD.md).

## Status

The project is being built spec by spec. [PROGRESS.md](PROGRESS.md) lists every task with its commit, and the sections below grow as features land.

## Run locally

```bash
nvm use 22 && npm ci && npm run dev   # works with zero env vars
cp .env.example .env.local            # add a provider key for live AI
npm run verify && npm run test:e2e
```

With no AI key the app still works: Maigadi answers with deterministic "Elders answers". With no Upstash credentials the server uses an in-memory rate limiter.

## Architecture

- One Next.js 16 app on Vercel. Route Handlers only: `/api/ai/*`, `/api/fx`, `/api/health`.
- Statements are parsed on the device in a Web Worker and stored in IndexedDB (Dexie). There is no server database for user data.
- Upstash Redis holds only rate-limit counters, AI spend counters and the FX cache.
- Pinned stack and versions: [.kiro/steering/tech.md](.kiro/steering/tech.md).

## How we used Kiro

<!-- KIRO-STATS:START -->
| Kiro feature | Count | Where |
|---|---|---|
| Specs | 11 (84 requirements, 135 EARS criteria, 10/144 tasks done) | `.kiro/specs/` |
| Steering | 15 (7 always, 8 fileMatch) | `.kiro/steering/` |
| Agent hooks | 14 (1 PostFileCreate, 1 PostFileDelete, 5 PostFileSave, 1 PostTaskExec, 1 PostToolUse, 2 PreToolUse, 1 SessionStart, 2 Stop) | `.kiro/hooks/` |
| MCP servers | 4 (context7, chrome-devtools, fetch, village-oracle; village-oracle has 0 tools) | `.kiro/settings/mcp.json`, `mcp/village-oracle` |
| Property-based test files | 0 | `tests/pbt/` |
<!-- KIRO-STATS:END -->

## What's next

- Accounts and encrypted cloud sync, opt-in and end-to-end encrypted
- Curfew enforcement with an OS-level app blocker and bank card controls
- Bank and open-banking APIs (Mono and Okra in Nigeria, PSD2 in the EU) as an extra input
- More languages: Yoruba, Igbo, Hausa, French, Brazilian Portuguese. Each is one message file.
- Community-verified fee rules per bank with automatic `lastVerified` refresh

## Credits and licence

Fonts under the SIL OFL 1.1: Grenze Gotisch, Fraunces, Inter, IBM Plex Mono and Noto Sans (specimens). Art and sound are generated in code. Frankfurter provides reference FX rates.

**MIT License.** See [LICENSE](LICENSE).
