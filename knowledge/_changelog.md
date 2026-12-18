---
type: "changelog"
id: "okf-changelog"
last_revision: "2026-12-19"
---

# OKF change log

Every data change, newest first (rendered from `scripts/lib/okf-history.mjs`; counts below are from the latest build).

## 2026-12-19 — build
- `scripts/build-okf.mjs`: 4722 active official schemes, 7012 derived rules, 4719 benefits, 368 ministries, 4722 provenance rows.
- Eligibility parse status: 15 structured, 2116 partial, 2591 needs_manual_check.

## 2026-12-19 — Mobile seed and OKF rebuilt; ingest re-run found nothing new
- `mobile/assets/db/schemes.db` rebuilt from the database (`web/scripts/build-mobile-db.mjs`); local DB version bumped to 4.
- `ingest-myscheme.mjs plan` re-run against the 4,771 raw official records: 0 new schemes (4,763 already present by slug, 8 by name = the curated rows fixed in place).
- Dated full backup of the real data + sha256 manifest of the raw official files: `~/backups/schemex/real-data-*/` (`web/scripts/backup-real-data.mjs`).

## 2026-12-19 — Fake scheme set purged
- Deleted 4,126 `generated_template` schemes with their 4,126 benefits, 9,871 eligibility rules and 14,622 required-document rows (`web/scripts/purge-fake-schemes.mjs`; matched by provenance, transactional, backed up). Active count unchanged.
- Removed the generated catalog (4,148 template pages, 50 invented document pages, 326 ministry pages) from this folder and the old fake bundled mobile seed.

## 2026-12-19 — Curated rows verified against official data
- 21 hand-written rows compared with official records (`web/scripts/verify-curated.mjs`): 8 fixed in place from official data, 7 quarantined as duplicates of real rows, 6 quarantined as unverifiable. Active 4,735 -> 4,722.
- Hand-written eligibility limits and document lists that the official text does not state were dropped.

## 2026-12-19 — Structured eligibility derived from official text
- Deterministic parser (`web/src/lib/eligibility-parser.ts`) + `web/scripts/parse-eligibility.mjs`: rules with evidence; schemes marked structured / partial / needs_manual_check. Original text untouched.

## 2026-12-18 — Real catalog ingested from myscheme.gov.in
- `web/scripts/ingest-myscheme.mjs` (insert-only, provenance columns): 4,762 real schemes inserted (4,714 active, 48 quarantined by the quality pass), 4,771 official records fetched in total.

## 2026-12-18 — Quality pass quarantined the generated set
- `web/scripts/scheme-quality.mjs` flagged 4,126 rows as synthetic (template names, synthetic descriptions and URLs) and set them `quarantined`; 21 curated rows stayed active (commit 375653d).

## 2026-08-14 — Previous catalog v2.5.0 (generated, no longer exists)
- 4,148 schemes produced by a template generator in the Python backend (commits a761010, 0727ebe); not official data. See docs/HISTORY.md.
