// Dated, factual record of every change to the catalog's data, newest first. Appended by hand when the data changes;
// build-okf.mjs renders it into knowledge/_changelog.md together with the counts of the current build.
// Facts: docs/HISTORY.md, docs/DATA_VERIFICATION.md. Backups of every step live in ~/backups/schemex (outside the repo).
export const HISTORY = [
  { date: "2026-12-19", title: "Mobile seed and OKF rebuilt; ingest re-run found nothing new",
    lines: [
      "`mobile/assets/db/schemes.db` rebuilt from the database (`web/scripts/build-mobile-db.mjs`); local DB version bumped to 4.",
      "`ingest-myscheme.mjs plan` re-run against the 4,771 raw official records: 0 new schemes (4,763 already present by slug, 8 by name = the curated rows fixed in place).",
      "Dated full backup of the real data + sha256 manifest of the raw official files: `~/backups/schemex/real-data-*/` (`web/scripts/backup-real-data.mjs`).",
    ] },
  { date: "2026-12-19", title: "Fake scheme set purged",
    lines: [
      "Deleted 4,126 `generated_template` schemes with their 4,126 benefits, 9,871 eligibility rules and 14,622 required-document rows (`web/scripts/purge-fake-schemes.mjs`; matched by provenance, transactional, backed up). Active count unchanged.",
      "Removed the generated catalog (4,148 template pages, 50 invented document pages, 326 ministry pages) from this folder and the old fake bundled mobile seed.",
    ] },
  { date: "2026-12-19", title: "Curated rows verified against official data",
    lines: [
      "21 hand-written rows compared with official records (`web/scripts/verify-curated.mjs`): 8 fixed in place from official data, 7 quarantined as duplicates of real rows, 6 quarantined as unverifiable. Active 4,735 -> 4,722.",
      "Hand-written eligibility limits and document lists that the official text does not state were dropped.",
    ] },
  { date: "2026-12-19", title: "Structured eligibility derived from official text",
    lines: ["Deterministic parser (`web/src/lib/eligibility-parser.ts`) + `web/scripts/parse-eligibility.mjs`: rules with evidence; schemes marked structured / partial / needs_manual_check. Original text untouched."] },
  { date: "2026-12-18", title: "Real catalog ingested from myscheme.gov.in",
    lines: ["`web/scripts/ingest-myscheme.mjs` (insert-only, provenance columns): 4,762 real schemes inserted (4,714 active, 48 quarantined by the quality pass), 4,771 official records fetched in total."] },
  { date: "2026-12-18", title: "Quality pass quarantined the generated set",
    lines: ["`web/scripts/scheme-quality.mjs` flagged 4,126 rows as synthetic (template names, synthetic descriptions and URLs) and set them `quarantined`; 21 curated rows stayed active (commit 375653d)."] },
  { date: "2026-08-14", title: "Previous catalog v2.5.0 (generated, no longer exists)",
    lines: ["4,148 schemes produced by a template generator in the Python backend (commits a761010, 0727ebe); not official data. See docs/HISTORY.md."] },
];
