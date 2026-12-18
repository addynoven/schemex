# Data pipeline: what really runs

One real source: the public myscheme.gov.in API. Everything below lives in `web/scripts/` unless noted. Every DB-writing step takes a
table backup into `~/backups/schemex/` (outside the repo, mode 600) first; none prints the database URL (it is read from `DATABASE_URL`
or `~/.config/schemex-neon.url`).

```text
myscheme.gov.in API
   │ ingest-myscheme.mjs fetch   (polite: serial, 2 s delay, resumable, RAM guard; raw JSON kept in ~/backups/schemex/myscheme-raw)
   ▼
raw official files (4,771 records)
   │ ingest-myscheme.mjs plan    (dry run: map, score quality, dedupe by slug/normalised name; prints counts + samples)
   │ ingest-myscheme.mjs apply   (backup, then INSERT ... ON CONFLICT (slug) DO NOTHING; never updates or deletes)
   ▼
Postgres (Neon): schemes (+ benefits)     provenance: data_source, source_id, source_url, quality_score, quality_flags
   │ parse-eligibility.mjs plan|apply   (deterministic parser -> eligibility_rules with evidence; replaces only its own rows)
   ▼
schemes.eligibility_parse_status ∈ structured | partial | needs_manual_check
   │
   ├─▶ Next.js route handlers (Vercel): /api/schemes*, /api/eligibility/explain, /api/stats ...   (web + mobile share this backend)
   ├─▶ ../scripts/build-okf.mjs          -> knowledge/ (Frictionless data package, markdown pages, _changelog.md); --check runs in CI
   └─▶ build-mobile-db.mjs               -> mobile/assets/db/schemes.db (offline seed; the app then delta-syncs)
```

## Scripts

| Script | Writes to DB? | Purpose |
|---|---|---|
| `ingest-myscheme.mjs fetch` | no | download raw official records (needs the public site API key via `MYSCHEME_API_KEY`) |
| `ingest-myscheme.mjs plan` | no | dry run |
| `ingest-myscheme.mjs apply` | insert-only | add schemes not already present; backup first |
| `parse-eligibility.mjs plan|apply` | rules it created + parse status | derive structured eligibility; backup first |
| `verify-curated.mjs`, `purge-fake-schemes.mjs` | yes, one-off | owner-approved cleanup (2026-12-19), kept for the record; refuse to run if counts differ |
| `scheme-quality.mjs --csv --enforce` | no (CI) | ratchet over `knowledge/data` |
| `scheme-quality.mjs --apply` | status/score of non-official rows only | legacy scorer; official (`myscheme`) rows are skipped |
| `backup-real-data.mjs` | no | dated full backup of the real tables + sha256 manifest of the raw files |
| `build-mobile-db.mjs` | no | rebuild the mobile seed |
| `../scripts/build-okf.mjs [--check]` | no | rebuild / validate `knowledge/` |

## Provenance and safety

- `schemes.data_source`: `myscheme` (official), `curated` (13 quarantined hand-written rows), none other remain. `source_id`, `source_url` point to the official record;
  `knowledge/data/source_manifest.csv` adds the sha256 of the raw file.
- `status = 'quarantined'` hides a row everywhere (API, sync, OKF). The admin DELETE endpoint quarantines instead of deleting.
- `/api/schemes/sync` and `/api/schemes/version` are SELECT-only and count active schemes only (tests in `catalog_write_safety.test.ts`).
- A guard test fails CI if TRUNCATE / DROP TABLE or the old fake-feed names reappear in the live tree.
- Required documents are not published by the source and are never generated.

## Day-to-day

```bash
cd web
node scripts/ingest-myscheme.mjs plan            # anything new upstream?   (fetch first to refresh the raw files)
node scripts/ingest-myscheme.mjs apply
node scripts/parse-eligibility.mjs apply
node scripts/backup-real-data.mjs
node ../scripts/build-okf.mjs && node ../scripts/build-okf.mjs --check
node scripts/build-mobile-db.mjs                 # then bump LOCAL_DB_VERSION in mobile/src/core/database/local-db.ts if the seed changed
```
Append a dated entry to `scripts/lib/okf-history.mjs` for every data change; it becomes `knowledge/_changelog.md`.
