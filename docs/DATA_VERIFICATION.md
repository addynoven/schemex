# Verification of the 21 hand-written ("curated") schemes

Run 2026-12-19 with `web/scripts/verify-curated.mjs` (owner-approved). Each curated row was compared with the official
myscheme.gov.in record (4,771 official records fetched by `ingest-myscheme.mjs`). Backup of all affected tables:
`~/backups/schemex/tables-before-verify-curated-*.json` (outside the repo). Nothing was deleted.

Why it mattered: the hand-written eligibility rules contained limits that the official text does not state
(PM-KISAN "income <= 2,00,000", PM-JAY "<= 1,50,000", PMUY "<= 1,20,000", PMMVY "<= 8,00,000"; Ladli Behna age 21-60 vs
official 23-<60; MMVY age 16-25), plus invented required-document lists. Those would have given citizens wrong answers.

| Result | Count | Rows |
|---|---|---|
| Fixed in place from official data (name, ministry, state, links, eligibility text, benefit; hand-written rules, benefits and documents dropped; rules re-derived by the parser) | 8 | pm-kisan, pm-ujjwala-yojana, pm-mudra-yojana, atal-pension-yojana, pm-matru-vandana-yojana, mh-majhi-ladki-bahin, mh-namo-shetkari-yojana, ugc-research-grant-faculty |
| Quarantined: the official scheme already exists as its own active row (duplicate) | 7 | ayushman-bharat-pmjay (= ab-pmjay), ignoaps-old-age-pension (= nsap-ignoaps), pm-vishwakarma (= pmv), pm-fasal-bima-yojana (= pmfby), mp-ladli-behna-yojana (= cmlby), mp-medhavi-vidyarthi-yojana (= mmvy), ka-gruha-lakshmi-scheme (= gls) |
| Quarantined: no counterpart in the official data, cannot verify | 6 | sukanya-samriddhi-yojana, pmay-gramin, post-matric-scholarship, mp-kisan-kalyan-yojana, ka-yuva-nidhi-scheme, mp-st-scholarship-class-9-10 |

Quarantined rows keep a `quality_flags` marker (`duplicate_of_official:<slug>` / `unverified_no_official_counterpart`)
and can be restored from the backup. Active schemes after the run: 4,722 (all `data_source = 'myscheme'`).
