# Eligibility parsing: from official text to checkable rules

Source: `schemes.eligibility_text` (official myscheme.gov.in prose, never modified). Parser: `web/src/lib/eligibility-parser.ts`
(pure, deterministic, Vitest-covered). Backfill: `node web/scripts/parse-eligibility.mjs plan|apply` (backs up `schemes` and
`eligibility_rules`, replaces only rows it created: `source` in `parsed`/`structured`).

## Design rules

1. **Conservative.** A rule is emitted only when a clause states it about the applicant unambiguously. Anything else yields nothing
   and the clause is reported as uncovered. Excluded on purpose: alternatives ("or", "any one of the following", standalone `OR` lines),
   third parties (spouse, groom/bride, child, employer), exclusions ("not eligible"), durations (experience, residence, service years),
   amounts with several values (rural/urban), conflicting bounds, multi-section texts.
2. **Traceable.** `eligibility_rules.evidence` holds the source clause; `description` is human readable.
3. **Honest statuses.** `eligibility_parse_status`: `structured` (all clauses covered), `partial` (some), `needs_manual_check` (no text-derived rule).
   The state rule comes from `schemes.state` (`source = 'structured'`) and does not count as a text-derived rule.
4. **No invention.** Required documents are not in the source and are not generated.

## Fields extracted

`age` (between/gte/lte/gt/lt, senior citizen = 60), `gender`, `annual_income` (lt/lte, monthly x12, lakh/crore), `caste_category`
(sc/st/obc/ews, lists as `in`), `occupation` (farmer, agri_labor, artisan, construction), `is_differently_abled`, `is_student`, `is_bpl`,
`marital_status` (widowed/unmarried), `residence_area` (rural/urban), `state` (structured column).

## Evaluation (`web/src/lib/eligibility-engine.ts`)

Profile is normalised (`normalizeProfile`: age from date of birth, `is_student` from occupation, form labels folded to the rule
vocabulary). Result per scheme: `eligible` (all rules pass, status structured), `likely_eligible` (all rules pass, status partial),
`nearly_eligible` (missing information or a soft failure such as income), `needs_manual_check` (no text-derived rule), `ineligible`
(any hard failure: state, gender, age, caste, disability). This follows the family-eligibility design in
`docs/Govt Scheme Navigator/Household Welfare Graph and Family Eligibility Engine.md` for the single-citizen path; the household graph
and document-readiness meter (`Document Vault and Scheme Readiness Meter.md`) stay as designed: readiness needs document lists, which
the official source does not publish.

## Coverage (4,722 active schemes, 2026-12-19)

| Status | Schemes |
|:---|---:|
| structured | 15 |
| partial | 2,116 |
| needs_manual_check | 2,591 |

Schemes with at least one text-derived rule: 2,131. Rules per field (schemes): state 4,013 (structured column), age 790, annual_income 572,
is_student 416, occupation 315, gender 258, caste_category 256, is_bpl 148, is_differently_abled 143, residence_area 50, marital_status 47.

## Known limits

Precision was spot-checked by reading samples of every field; recall is deliberately modest. Clauses like marks cut-offs, land holding,
documents held, or "belongs to one of the following" lists are not machine-checked and keep the scheme at `partial`.
