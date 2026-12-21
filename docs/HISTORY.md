# History: how the fake catalog got in, how it was found, how it was removed

Factual record. Dates are commit dates or run dates; hashes are in this repo's git history.

## 1. August 2026: the generated catalog (Python backend)

The first backend was a Python/FastAPI service (kept outside this repo as history; never copy it back).
Two modules created the data the app served as "official":

- **`app/services/ingestion/open_gov_data.py`** (commit `a761010`, 2026-08-14, "connect real government open data feeds ...
  populated 35 live schemes"). Despite the name it was a hand-typed Python dictionary (`REAL_GOV_FEEDS`) of about 35 schemes,
  served by our own server through `app/routers/open_data.py` (`/open-data/feeds/{source}`, with ETag support). It was **not a
  government API**: the "feed" and the "client" that consumed it were both ours. Its eligibility rules and required-document lists were
  written by hand, not taken from an official source.
- **`app/services/ingestion/large_scale_gov_crawler.py`** (commit `0727ebe`, 2026-08-14, "expand pipeline to ingest complete
  4,160+ official scheme catalog across all 36 States/UTs"). Despite the name it did **not crawl anything**: it looped over a list of
  states with a per-state quota (for example Uttar Pradesh 180, Maharashtra 160) and over sector templates, and generated scheme
  records from them (names like "Bihar Phase-12 Solar Krishi Pump Subsidy", "PM National Post-Matric Merit Scholarship Phase 16",
  invented descriptions, fabricated application URLs, generated eligibility rules and document lists). This produced **4,126
  fake "Phase-N" schemes** on top of the 21 hand-written ones (4,147 rows, later 4,148 with one scraped boilerplate row).

The documentation of that period (CDC pipelines, circuit breakers, stealth harvesters, "4,148 schemes compiled to bitsets") described
this as a production ingestion system. It was a design on paper plus the two generators above. Those documents now live in
[`docs/history/`](history/) with a banner.

The generated set was exported as the first `knowledge/` (OKF v2.5.0: 4,148 scheme pages, 326 ministry pages, 50 document pages), loaded
into Postgres by `db-setup.mjs` (which truncated and reloaded the tables), and bundled into the mobile app as `mobile/assets/db/schemes.db`.

## 2. How it was found (2026-12-18)

While rescuing the repo, a data-quality pass (`web/scripts/scheme-quality.mjs`, commit `375653d`, see
[DATA_QUALITY_AUDIT.md](DATA_QUALITY_AUDIT.md)) scored every row. Findings: 4,126 rows had template names (`Phase-N` clones), identical
generator descriptions, fabricated `application_url`s (`serviceonline.gov.in/<state>`, `dbtbharat.gov.in/<slug>`) and empty
`official_website`, `launch_date`, `tags`. They were set `status = 'quarantined'` (not deleted) and marked `data_source = 'generated_template'`.
Only 21 hand-written rows stayed active. A data-quality CI ratchet was added.

The real source was then identified: the public site/API of myscheme.gov.in (robots.txt allows crawling). `web/scripts/ingest-myscheme.mjs`
fetched 4,771 official records politely (serial, 2 s delay, resumable, raw JSON kept outside the repo) and inserted 4,762 real schemes
(4,714 active, 48 quarantined by the quality pass) with provenance columns (`source_url`, `source_id`, `data_source = 'myscheme'`).

## 3. How it was removed (2026-12-19, PRs #16 to #22)

| PR | What |
|---|---|
| #14, #15 | Deterministic eligibility parser + engine: rules derived from official text with evidence; honest `needs_manual_check` instead of "eligible for everyone". |
| #16 | The 21 hand-written ("curated") rows were compared with official records: 8 fixed in place, 7 duplicates and 6 unverifiable rows quarantined. Their income limits and document lists were not in the official text. ([DATA_VERIFICATION.md](DATA_VERIFICATION.md)) |
| #17 | Purge: 4,126 `generated_template` schemes deleted with 4,126 benefits, 9,871 rules and 14,622 required-document rows. Matched by provenance (`data_source`, `status`, no `source_id`/`source_url`, synthetic flags), never by name; backed up first; one transaction; active count asserted unchanged. The fake `knowledge/` set, `db-setup.mjs`'s CSV reload and the bundled mobile seed were replaced. |
| #18 | Removed dead sync wiring: `docker-compose.sync.yml` and `mobile/scripts/simulate_delta_sync.py` (it UPDATEd a real production row). `/api/schemes/sync` stays: it only reads. |
| #19 to #21 | Public browse/search/detail/check flow, real numbers in README/docs, OKF regenerated from real data (`scripts/build-okf.mjs`). |
| #22 and later | Write-safety hardening and tests; backups and changelog; this documentation rewrite. |

Active catalog after the work: **4,722 real schemes**. Counts are recorded in [`knowledge/_changelog.md`](../knowledge/_changelog.md).
Backups of every step are in `~/backups/schemex/` (outside the repo, mode 600).

## 4. What was learned

- A module name is not evidence: "open_gov_data" and "large_scale_gov_crawler" never talked to a government.
- Quarantine first, delete later, and match deletions on provenance columns, not on names.
- Never invent documents or eligibility: the official source publishes neither required-document lists nor structured rules, so the app
  derives rules from the text (with evidence) and says "needs manual check" when it cannot.
