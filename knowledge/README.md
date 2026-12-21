# Open Knowledge Framework (OKF) — Indian welfare scheme catalog

> Frictionless Data Package v2 · 4722 active schemes · built from official myscheme.gov.in records · license: GODL-India

```text
knowledge/
├── datapackage.json         # Frictionless descriptor (schemas, keys, licenses)
├── index.md                 # counts by central category / state
├── _changelog.md
├── data/
│   ├── schemes.csv          # 4722 rows, incl. official eligibility_text + parse status
│   ├── eligibility_rules.csv # 7012 derived rules with evidence
│   ├── benefits.csv         # 4719
│   ├── source_manifest.csv  # provenance: official id, URL, raw sha256
│   └── ministries.csv       # 368
├── schemes/central/<category>/<slug>.md and schemes/states/<state>/<slug>.md
├── ministries/<slug>.md
└── documents/README.md      # no document data exists in the source
```

## Eligibility rules are derived, never guessed

`eligibility_text` is the official text, untouched. `eligibility_rules.csv` holds rules extracted from it by a deterministic parser
(`web/src/lib/eligibility-parser.ts`); every `parsed` rule carries the clause it came from in `evidence`; `structured` rules come from the scheme's
state column. `eligibility_parse_status`:

- `structured` (15): every clause was turned into a rule.
- `partial` (2116): some rules extracted, other conditions only in the official text.
- `needs_manual_check` (2591): nothing could be extracted reliably; read the official text. Never treat as "eligible for all".

## Required documents

The official source publishes no document lists, so there is no `required_documents` resource.

## Provenance and history

`data/source_manifest.csv` gives the official record id, URL and sha256 of the raw file for each scheme. `_changelog.md` records every data change with counts and dates. How the data is produced: `docs/DATA_PIPELINE.md`; how the earlier generated catalog was found and removed: `docs/HISTORY.md`.

## Rebuild and validate

```bash
node scripts/build-okf.mjs          # rebuild from the database (needs DATABASE_URL or ~/.config/schemex-neon.url)
node scripts/build-okf.mjs --check  # offline validation against datapackage.json (also run in CI)
frictionless validate knowledge/datapackage.json   # optional, official CLI
```
