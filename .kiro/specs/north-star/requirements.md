# Requirements Document

## Introduction

**Purpose.** This spec holds the product contract and the walking skeleton. Its job is to make the north star measurable and to make `main` deployable from the first day.
**Sources:** Part 2 §1 (architecture, routes, headers, env) and §2 (stack, scripts); Part 1 §7.2 (budgets); this part §1.

## Requirements



### Requirement 1: North star

*User story:* As a person losing money to fees and habits, I want to give the app any statement and see every leak with its cost and a fix, so that I can act without giving anyone my bank login.

  1. WHEN a user gives the village any bank statement (PDF, Excel, CSV or pasted SMS/email alerts, one or several files), THE SYSTEM SHALL reveal every spirit eating their money, each with its monthly cost and at least one banish action, within 30 seconds for statements up to 30 pages, without a bank login and without the raw file leaving the device.
  2. THE SYSTEM SHALL show the sentence "The raw file never leaves your device. With Maigadi awake, only redacted lines or aggregates do." on the Offering screen and the privacy notice, in the active language.
  3. WHEN no AI provider is configured or reachable, THE SYSTEM SHALL still complete the scan, show every spirit and banish action, and answer chat with "The Elders answer".

### Requirement 2: Always deployable

  1. WHEN a commit lands on `main`, THE SYSTEM SHALL build with `npm run build` and zero environment variables set.
  2. WHEN `npm run verify` runs, THE SYSTEM SHALL typecheck, lint with zero warnings, reject stubs, check i18n parity and run all Vitest projects, failing on any error.

### Requirement 3: Server foundation

  1. THE SYSTEM SHALL parse all server env vars with Zod at module load in `src/server/env.ts`, and SHALL NOT expose any secret through a `NEXT_PUBLIC_` variable.
  2. IF Upstash credentials are missing, THEN THE SYSTEM SHALL use an in-memory limiter per instance and log one warning.
  3. THE SYSTEM SHALL send the security headers of Part 2 §1.6 on every response.

### Requirement 4: Offline shell

WHEN the app has loaded once and the device goes offline, THE SYSTEM SHALL serve the app shell and keep parsing, detection and the Calm view working.


### Requirement 5: Budgets

THE SYSTEM SHALL meet the performance budgets of Part 1 §7.2, enforced by Lighthouse CI and bundle checks in CI.
