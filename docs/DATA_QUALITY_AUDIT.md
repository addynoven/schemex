> **Historical audit (2026-12-18)** of the generated catalog, which has since been deleted. See [HISTORY.md](HISTORY.md).

# Scheme data quality audit (2026-12-18)

## Findings (production Neon DB, identical to `knowledge/data/*.csv`)

| Check | Count (of 4,147 schemes) |
|---|---|
| Names with a `Phase-N` suffix (clones of one template) | 2,453 |
| Descriptions from the generator template ("Implemented by <State> government for citizen welfare." / "Central flagship program: ...") | 4,125 |
| Distinct description stems across the whole catalog | 116 |
| `application_url` fabricated (`serviceonline.gov.in/<state>`, `dbtbharat.gov.in/schemes/<slug>`) | 4,126 |
| Category `General` (catch-all) | 220 |
| Scraper boilerplate captured as a scheme name (id 4148: "You need to sign in before applying for schemes") | 1 |
| `official_website`, `launch_date`, `tags` empty | 4,147 each |
| Plausibly real, curated schemes | 21 |

Examples: `Bihar Phase-12 Solar Krishi Pump Subsidy`, `PM National Post-Matric Merit Scholarship Phase 16`,
`Delhi Phase-2 Sukanya Samriddhi High-Interest Top-Up` (Sukanya Samriddhi is a central scheme; no per-state clone exists).

## Root cause

`backend/app/modules/ingestion/crawler.py` (v1, now only in git history, e.g. `git show 7987e22:backend/app/modules/ingestion/crawler.py`)
was not a crawler: `generate_all_3000_schemes()` loops `STATES_AND_UTS x SECTOR_TEMPLATES` with a per-state
target count and appends `Phase-{iteration}` until the target is hit. Eligibility rules, amounts, ministries and URLs
are templated or invented. `dump_full_okf_catalog.py` then exported this to `knowledge/data` and `db-setup.mjs` loaded it.
The real scraper (`myscheme_scraper.py`) contributed only a few rows.

## Fix in this repo

* `web/scripts/lib/scheme-quality.mjs`: validation rules + 0-100 quality score (name pattern, required fields,
  gov URL, benefits/rules/docs present, duplicate names, generator fingerprints). Publish bar: no hard flag and score >= 70.
* `web/scripts/scheme-quality.mjs`: DB dry-run (default), `--apply` (backs up `schemes` to `~/backups/schemex/` first, never deletes,
  sets `status='quarantined'` + `quality_score/flags/data_source`), `--csv --enforce` for CI, `--check-urls` for reachability.
* All public reads (`/api/schemes*`, sync, stats, chat tools, eligibility) only use `status='active'`.
* `.github/workflows/data-quality.yml`: ratchet via `knowledge/data/quality-baseline.json` (quarantined may not grow, published may not shrink).
* `pnpm db:setup` re-scores after import so the junk never surfaces again.

## Not done / next

* Real data ingestion: myscheme.gov.in returns 403 to plain HTTP and its API needs a key; the only open scraper found is
  `artpar/myscheme-scraper` (MIT, Playwright). Running it is a heavy browser job, so it is deferred. Imported rows must set
  `data_source` to the origin and AI-filled fields must be marked unverified (never invent eligibility or amounts).
* The mobile sync endpoint now omits quarantined schemes but has no tombstones, so already-synced devices keep stale rows.
