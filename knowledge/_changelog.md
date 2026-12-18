---
type: "changelog"
id: "okf-changelog"
last_revision: "2026-12-18"
---

# OKF change log

## 2026-12-18
- Rebuilt from the real database by `scripts/build-okf.mjs`: 4722 active official schemes, 7012 derived rules, 4719 benefits, 368 ministries.
- Removed the previous generated catalog (4,148 template schemes) and its invented document taxonomy.
- Added `eligibility_text`, `eligibility_parse_status`, rule `source` and `evidence`; dropped `required_documents` (not in the official source).
