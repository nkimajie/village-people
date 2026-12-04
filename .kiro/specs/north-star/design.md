# Design Document

**Sources:** Part 2 §1 (architecture, routes, headers, env) and §2 (stack, scripts); Part 1 §7.2 (budgets); this part §1.

## Design notes

- The architecture is fixed by Part 2 §1.
- CI is `.github/workflows/ci.yml` (jobs: verify, e2e, lighthouse, build-without-secrets), plus `health.yml` (a daily deep health check against the live URL using the `HEALTH_TOKEN` GitHub secret).
- The bundle budget check is `scripts/check-bundle.mjs`. It reads `.next` build output and fails over budget.
- Lighthouse CI config is `lighthouserc.json`, which uses `npx @lhci/cli autorun` against `npm run start`.


## Decisions made during build

- create-next-app 16.4.6 generated a Tailwind setup through `@tailwindcss/turbopack` plus `cacheComponents` and `partialPrefetching`. BUILD.md Part 2 §2.1 pins `@tailwindcss/postcss`, and neither flag is in the architecture, so `next.config.ts` drops all three and `postcss.config.mjs` wires Tailwind.
- vitest 5.1.2 needs `@types/node` ^22 or >=24 and the template shipped ^20, so `@types/node` is pinned to 22.20.7 (matches Node 22 LTS).
- The scaffold ran in a temp directory and was copied into the repo, because create-next-app refuses to write into a non-empty directory.
- `package.json` has `"type": "module"` so the Vite and ESLint configs load as ESM.
- The `no-literal-jsx-text` rule (i18n task 6) was built during north-star task 4 because the ESLint config references it. i18n task 6 adds its remaining coverage.
- `scripts/hooks/secret-scan.mjs` skips content rules for `docs/BUILD.md` only, because the build document quotes one obviously fake key inside a test description and must stay unchanged.
- Kiro hook payload shape for `--stdin` is unverified; the extractor reads `path`, `file`, `content`, `text`, `newStr` and `new_str` at any depth and exits 0 on anything else, as BUILD.md specifies. The PostToolUse `--changed` entry is the backstop.
- `check-bundle.mjs` counts the gzipped scripts that the prerendered HTML loads and ignores `noModule` polyfills, which modern browsers never fetch. The empty shell measures 131.4 KB of the 170 KB first-load budget, so later specs have about 38 KB for fonts, i18n runtime and the shell.
- `health.yml` reads the live URL from the repository variable `LIVE_URL` and the `HEALTH_TOKEN` secret, and does nothing until both exist.
- The service worker source lives in `scripts/sw.template.js`; `prebuild` writes `public/sw.js` with the git sha (git-ignored), and `dev` deletes it so development never runs a stale worker. The precache loop is sequential and cancels the body of every non-OK response: unread 404 bodies held HTTP connections and stalled `install` once the per-host pool filled.
- Error and 404 copy moved into the message files in i18n task 3 (`404.*`, `err.*`).
- The worker template is `scripts/sw.template.js`, outside `src/`, because the shipped worker is a public asset (`public/sw.js`) and not page code. Its only network calls are same-origin shell precaches. Registration is gated by the build constant `__VP_PRODUCTION__` from `compiler.define`, so client code never reads `process.env`.
- `next.config.ts` exports a phase function. `NODE_ENV` is not yet set when `next dev` loads the config, and `compiler.define` takes real booleans (a JSON string "false" is truthy).
