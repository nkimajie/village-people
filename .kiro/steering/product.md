---
inclusion: always
---
# Product: Village People — Who Dey Chop My Money?

## One line
Upload any bank statement and watch the village wake up: every money leak becomes a spirit, sized by what it costs you per month, and Maigadi — your AI watchman twin — helps you banish them.

## Who it is for
- Nigerians at home on GTBank, Access, Zenith, UBA, First Bank, OPay, Moniepoint, Kuda, PalmPay.
- The Nigerian diaspora (Portugal first, then UK/EU/US) on Revolut, Wise, Monzo, N26, Millennium BCP, CGD, sending money home (EUR/GBP/USD → NGN).
- Anyone who wants to see where their money goes without giving a bank login.

## The hackathon frame
Kiroween 2026, category **Costume Contest**: a haunting, polished UI where the spooky design *does the work* — spirit size = monthly cost, glow = new this upload, fade = banished, flicker = low confidence; the lantern reveals the line items behind each spirit. Judged equally on Potential Impact, Technological Implementation (depth/variety of Kiro use), Design, Innovation and Presentation. Judging runs 16 Dec 2026 – 29 Jan 2027; the live app must keep working the whole time.

## North star (EARS)
WHEN a user gives the village any bank statement (PDF, Excel, CSV or pasted SMS/email alerts, one or several files), THE SYSTEM SHALL reveal every spirit eating their money, each with its monthly cost and at least one banish action, within 30 seconds for statements up to 30 pages, without a bank login and without the raw file ever leaving the device.

Honest privacy line (exact wording): "The raw file never leaves your device. With Maigadi awake, only redacted lines or aggregates do."

## Core experience (all built)
1. Language pick on first launch: English, Naija Pidgin, Português (Portugal). Changeable any time.
2. Privacy promise → onboarding with Maigadi (silhouette builder, name, occupation, income pattern, country & currencies, family abroad, goals, weakest habit, tone).
3. The Offering: drop PDFs / Excel / CSV (many at once), paste alerts, or "Try the Demo Village".
4. Spirit Scan, available **any hour of the day** — "Village people dey move anytime — dem no dey wait for night." Knock-knock → "NEPA don take light!" → hold "Wake the Village" → spirits emerge with Nollywood title cards → Maigadi steps in.
5. The Village: lantern reveal, Keep / Banish / Not sure triage, Family Duty lantern boats, Money Rescued (Pledged / Confirmed), "UP NEPA!" when a spirit is banished.
6. Maigadi chat (provider-agnostic AI, deterministic "Elders answer" fallback), Watch Report, actions only after a confirm tap.
7. Calm View: plain dashboard toggle ("Off the drama, show me numbers").
8. Tales by Moonlight: 6-page monthly book with page flip and a share card (amounts hidden by default).
9. Settings: language, watchman, experience tier, sound, AI/BYOK, export ("Take your bones with you"), "Burn the Village".

## The 11 spirits (ids are canonical)
currency-vampire (FX spread on remittances), madam-debit-debit (subscriptions), midnight-spender (23:00–04:00 spending, by transaction time not scan time), kobo-termites (bank fees), fake-alert-ghost (unmatched credit alerts, unreversed failed transfers), mr-all-of-you (food delivery), bush-baby (micro top-ups), bunk-shaker (loan interest/late fees, BNPL), harmattan-haze (untracked cash), odds-whisperer (net betting loss), echo-debit (duplicate charges).
Family Duty remittances are **love, not a leak**: shown as lantern boats crossing a river; only the FX spread is a spirit.

## Maigadi (the twin)
Default name "Maigadi" (Hausa: watchman), renameable. The user's own silhouette holding a lantern — never an ethnic depiction. Warm, a bit cheeky, never shaming, never religious, never blames people. Tones: Gentle (default), Straight-talk, Roast (opt-in; never for odds-whisperer or bunk-shaker). The model never writes digits: numbers are fact slots filled by code.

## Quality bar
World-class, award-level, cinematic UI that remains readable (WCAG 2.2 AA), keyboard-operable, reduced-motion aware, muted by default, and fast on a mid-range Android (Full / Standard / Lite tiers). Mobile-first.

## Out of scope (README "What's next" only)
Accounts and cloud sync (Supabase), bank API connections, OS-level app blocker for curfews, more languages beyond the three, native apps.

## Source of truth
docs/BUILD.md. Part 1 = screens and copy; Part 2 = data and engine; Part 3 = AI; Part 4 = Kiro and delivery.
