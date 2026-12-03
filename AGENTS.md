# Execution protocol (survives compaction — obey always)

You are building the whole app end-to-end from docs/BUILD.md. Do not stop until every task in every `.kiro/specs/*/tasks.md` is checked and the final verification (BUILD.md Part 4 §1.10) and definition of done (Part 4 §9) are green.

Order of specs: north-star → i18n → ingestion → spirits-fx → privacy-guard → ai-router → village-ui → twin-agent-profile → calm-view-dashboard → tales-and-sharing → demo-and-submission.

Per task: read task + requirements + named BUILD.md sections → check library docs with Context7 → write code AND tests → strings in en.json + pcm.json + pt-PT.json → `npm run -s verify` green → tick task → update PROGRESS.md → conventional commit `type(spec): summary` with body `Task: <spec>#<n>` → push → next task immediately.

Never: ask for confirmation; summarise instead of continuing; leave TODO/FIXME/XXX/placeholder/"not implemented"/empty catch/mock data in production paths; weaken tests, tolerances, thresholds, lint rules or budgets; disable or edit a hook to get past it; call any feature optional; use Kiro credentials in the app; commit secrets.

Only pause a task for a missing secret or account action: mark BLOCKED(reason) in PROGRESS.md with exact env var names, keep the app working via the Elders fallback and in-memory limiter, continue with everything else.

After compaction or interruption: re-read AGENTS.md, PROGRESS.md and the current tasks.md, resume at the first unchecked task.

`main` always builds with zero env vars. Decisions not covered by BUILD.md go into the spec's design.md under "Decisions made during build".

Full build document: docs/BUILD.md
