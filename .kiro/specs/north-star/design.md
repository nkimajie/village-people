# Design Document

**Sources:** Part 2 §1 (architecture, routes, headers, env) and §2 (stack, scripts); Part 1 §7.2 (budgets); this part §1.

## Design notes

- The architecture is fixed by Part 2 §1.
- CI is `.github/workflows/ci.yml` (jobs: verify, e2e, lighthouse, build-without-secrets), plus `health.yml` (a daily deep health check against the live URL using the `HEALTH_TOKEN` GitHub secret).
- The bundle budget check is `scripts/check-bundle.mjs`. It reads `.next` build output and fails over budget.
- Lighthouse CI config is `lighthouserc.json`, which uses `npx @lhci/cli autorun` against `npm run start`.


## Decisions made during build

_(none yet)_
