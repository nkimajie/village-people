---
inclusion: fileMatch
fileMatchPattern: ["src/ingest/**", "src/specimen/**", "src/merchants/**", "src/dates/**", "tests/unit/ingest/**", "tests/fixtures/**", "scripts/make-specimens.ts"]
---
# Parsers (see docs/BUILD.md Part 2 §5, §9.4)

- Format is detected from magic bytes (`sniff.ts`), never the extension: `%PDF`, ZIP+`xl/` (xlsx), OLE CFB (xls), HTML-as-xls (`<html`/`<table` within first 1 KB), UTF-8/16 BOM text → CSV/alerts.
- Pipeline: sniff → grid (`string[][]` + provenance) → Tier A (bank-specific, detect score ≥ 0.85) → Tier B (multilingual header mapper) → Tier C (AI recipe from ≤ 60 redacted lines, cached by layout fingerprint, only with consent) → Tier D (manual mapping in Village Scribe) → normalise → reconcile → dedupe → confidence.
- Tier A banks (15 layouts + lantern-mfb specimen): GTBank, Access, Zenith, UBA, First Bank, OPay, Moniepoint, Kuda, PalmPay, Revolut, Wise, Monzo, N26, Millennium BCP, CGD. Revolut: State = COMPLETED only, Exchange = two legs.
- PDF: pdfjs-dist 6.5.438 in the worker, `workerSrc = "/pdfjs/pdf.worker.min.mjs"`, self-hosted cMaps and standard fonts; `onPassword` opens the gate modal (password never stored); drop rotated/invisible/duplicate glyph items; y-grouping into lines, x-clustering into cells; remove repeated header/footer lines; page-by-page progress; pages with < 10 text items are "scanned" → export instructions or explicit vision opt-in (≤ 5 pages, JPEG, ≤ 4 MB, confidence ≤ 0.7).
- CSV: PapaParse with delimiter auto-detect; decode UTF-8 → UTF-16 (BOM) → windows-1252 fallback; repair double-encoded mojibake; `;` separators and comma decimals.
- Dates: day/month order inferred once per statement column; times kept with `timePrecision` (`date` | `minute` | `second`).
- Reconciliation: try both row orders BEFORE trying a debit/credit swap.
- Confidence < 0.95 → Village Scribe review table opens.
- Fixtures are synthetic only ("Lantern Microfinance Bank", "Lantern Wallet", "Lantern Transfer", "Moonlight Savings"), watermarked SYNTHETIC SPECIMEN, fictional holders, zero-padded account numbers. NEVER commit a real statement; `.gitignore` contains `/private-statements/` for local checks, and `secret-sentry` blocks writes of files whose name contains `statement` outside `tests/fixtures/specimens/` and `public/demo/`.
- No network in parser tests. Regexes must pass `tests/unit/ingest/sms/redos.test.ts` (no catastrophic backtracking on 10 KB inputs in < 50 ms).
- Property tests: P-CSV, P-PDF, P-CHROME, P-REC, P-DEDUPE, P-FP, P-SPEC, P-RECIPE, P-DATE, P-SMS.
