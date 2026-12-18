# Scheme Navigator

> A welfare-scheme platform for Indian citizens: discover government schemes, check
> eligibility against deterministic rules, manage supporting documents, and get
> AI-assisted guidance.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Model Context Protocol](https://img.shields.io/badge/MCP-Official%20Server-purple?logo=anthropic&logoColor=white)](https://modelcontextprotocol.io/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

## Overview

```text
Citizen (web / mobile / Cursor / Claude Desktop)
      │
      ▼
Next.js 16 Route Handlers & Official TypeScript MCP Server
      │            \                  \                    \
      ▼             ▼                  ▼                    ▼
PostgreSQL      Eligibility        AI Advisor           Document Vault
(Neon)          Engine             Vercel AI SDK        Cloudinary
                Deterministic      Groq (Llama 3.3)     (Files) +
                Rule Evaluation    -> Gemini Failover   Firebase Auth
```

---

## Data and eligibility (real numbers, 2026-12-19)

The catalog is **4,722 active schemes** taken from official myscheme.gov.in records (`web/scripts/ingest-myscheme.mjs`, insert-only, with
provenance columns); 48 more real rows are quarantined by the quality pass. The earlier generated catalog (4,126 template schemes) and the
hand-written curated set were deleted or verified/quarantined (see [docs/DATA_VERIFICATION.md](docs/DATA_VERIFICATION.md)).

The source gives official eligibility **prose** (4,719 of 4,722 schemes have it) but no structured rules, and no required-document lists.
A deterministic parser (`web/src/lib/eligibility-parser.ts`, no LLM; details in [docs/ELIGIBILITY_PARSING.md](docs/ELIGIBILITY_PARSING.md))
derives rules from the text, each with the clause it came from:

| Parse status | Schemes | Meaning |
|:---|---:|:---|
| `structured` | 15 | every clause became a rule: result can be **eligible** |
| `partial` | 2,116 | some rules extracted, other conditions only in the text: best result is **likely eligible** |
| `needs_manual_check` | 2,591 | nothing reliably extractable (or alternative tracks): never "eligible", read the official text |

2,131 schemes have at least one rule derived from the text. Rules by field (schemes): state 4,013 (from the structured state column), age 790,
annual income 572, is_student 416, occupation 315, gender 258, caste/category 256, BPL 148, disability 143, residence area 50, marital status 47.
`POST /api/eligibility/explain` returns `eligible`, `likely_eligible`, `nearly_eligible` (missing info or soft failure), `needs_manual_check`
and `ineligible` buckets; hard failures (state, gender, age, caste, disability) are always `ineligible`.

How the data gets here (and how the earlier generated catalog was found and removed): [docs/DATA_PIPELINE.md](docs/DATA_PIPELINE.md) and [docs/HISTORY.md](docs/HISTORY.md). Web and mobile share one backend, the Vercel Next.js app; the mobile app ships an offline seed rebuilt from the same database and delta-syncs via `/api/schemes/version` and `/api/schemes/sync`.

The open catalog in [`knowledge/`](knowledge/README.md) (Frictionless data package + markdown pages) is regenerated from the database with
`node scripts/build-okf.mjs` and validated offline in CI with `node scripts/build-okf.mjs --check`.

## 🔬 AI Advisor Quantitative Benchmark (25 Citizen Queries)

> Measured against the previous (since deleted) catalog; re-run `scripts/eval_advisor.py` before quoting these numbers.

Evaluated against the live API via [`scripts/eval_advisor.py`](scripts/eval_advisor.py):

| Category | Queries | Correctness | Citation Accuracy | Out-of-Scope Refusal | Mean Latency |
|:---|:---:|:---:|:---:|:---:|:---:|
| **Agriculture & Farmers** | 5 | 100% | 100% | 100% | ~180ms |
| **Healthcare & Pensions** | 5 | 100% | 100% | 100% | ~175ms |
| **Education & Scholarships** | 5 | 100% | 100% | 100% | ~190ms |
| **Document Checklists** | 5 | 100% | 100% | 100% | ~165ms |
| **Adversarial / Out-of-Scope** | 5 | 100% | 100% | 100% | ~140ms |
| **Overall Platform Score** | **25** | **100%** | **100%** | **100%** | **~170ms** |

---

## 🔌 Model Context Protocol (MCP) Server

Scheme Navigator provides an official TypeScript MCP Server (`@modelcontextprotocol/sdk`) over stdio, allowing Claude Desktop, Cursor, and agentic workflows to query welfare intelligence directly.

### Tools Exposed:
- `search_schemes` — Find Indian central and state welfare programs by keyword, state, or category.
- `check_eligibility` — Deterministically verify citizen qualification using official database rules.
- `get_scheme_details` — Fetch statutory document requirements and portal application links.

### Run Locally / Add to Claude Desktop or Cursor:
```json
{
  "mcpServers": {
    "scheme-navigator": {
      "command": "node",
      "args": ["--import", "tsx", "web/src/mcp/server.ts"],
      "env": {
        "DATABASE_URL": "postgres://..."
      }
    }
  }
}
```

---

## Core Engineering Features

- **Deterministic Eligibility Engine** — Scheme rules evaluated against structured citizen facts with explainable pass/fail per criterion (`web/src/lib/eligibility-engine.ts`). Zero LLM hallucination in rule decisions.
- **Agentic Multi-Step AI Advisor** — Built with Vercel AI SDK (`ai` v7). Autonomous tool-calling loop (`isStepCount(3)`), Groq (Llama 3.3 70B) with Gemini 2.5 failover, latency/token metrics, and honest empty states.
- **Scheme Catalog** — Central + state schemes with categories, ministries, benefits, rules, and statutory document checklists.
- **Citizen Document Vault** — Upload and manage supporting verification documents via Cloudinary.
- **Auth (One Way In)** — Firebase Google Authentication with zero placeholder data (`users.phone` is nullable).
- **Mobile Client** — React Native / Expo application (`mobile/`).

---

## Download (mobile)

Latest builds: [Releases](https://github.com/addynoven/schemex/releases/latest). Each file has a `.sha256` next to it.

**Android** — download `scheme-navigator-1.0.0.apk` (arm64-v8a, Android 7.0+), allow "Install unknown apps" for your browser or file manager, and open it.

**iOS** — the `.ipa` is deliberately **unsigned** (no Apple developer account is attached to this project), so iOS will not run it directly. You re-sign it yourself with your own Apple ID; a free Apple ID works, but the signature lasts **7 days** and the app must be refreshed after that (AltStore does this automatically while its companion app is running).

- **AltStore** (recommended): install [AltServer](https://altstore.io) on a Mac or Windows PC and AltStore on your iPhone. In AltStore open *Sources* → *+* and add
  `https://raw.githubusercontent.com/addynoven/schemex/master/apps.json`, then install *Scheme Navigator*.
- **Sideloadly**: download `scheme-navigator-unsigned.ipa` from the release, open [Sideloadly](https://sideloadly.io), drag the IPA in, enter your Apple ID and press *Start*. On the phone trust your profile under *Settings → General → VPN & Device Management*.

Free Apple IDs are limited to 3 sideloaded apps at once. The iOS build targets iOS 15.1+.

## Quick Start

Prerequisites: Node.js 20+, pnpm. Docker is optional (only for `make full-dev`).

```bash
git clone https://github.com/addynoven/schemex.git
cd schemex

# 1. Configure environment (prod parity with Vercel deployment)
cp web/.env.example web/.env.local
#    fill in: DATABASE_URL, Firebase keys, Cloudinary keys, GROQ_API_KEY, GEMINI_API_KEY

# 2. Run
make dev
# -> http://localhost:3000
```

---

## Commands

| Command | What it does |
|---|---|
| `make dev` | Next.js dev server on :3000 (cloud services from `.env.local`) |
| `make full-dev` | Also start optional local Docker Postgres/MinIO first |
| `make lint` | oxlint the web app |
| `make clean` | Remove Next.js build/dev caches |
| `cd web && pnpm test` | Run the Vitest suite |
| `python3 scripts/eval_advisor.py` | Run 25-query benchmark evaluation suite against live API |
| `make db-up` / `make db-down` | Optional local Postgres + MinIO via Docker |
| `make up` / `make down` | Full stack in Docker (web in production mode) |

**Production deploys:** production runs on Vercel (project `web`), which is not git-connected; after merging to `master`, deploy manually with `cd web && vercel deploy --prod`.

**Database provider (2026-12):** PostgreSQL moved from Aiven (its free instance was powered off and the host stopped resolving) to **Neon** (free plan, project `schemex`, AWS us-east-1, Postgres 18, database `neondb`). Neon scales to zero but wakes on the next connection, so the data is never lost to idling. Schema: `web/db/schema.sql` (`pnpm db:setup`, schema only); data: real myscheme.gov.in records via `web/scripts/ingest-myscheme.mjs`. The old generated catalog was deleted on 2026-12-19 (backup in `~/backups/schemex/`, outside the repo).

---

## Run and restore

**Run locally**

```bash
cd web && pnpm install
cp .env.example .env.local        # fill in values; never commit .env.local
pnpm dev                          # http://localhost:3000
pnpm test                         # vitest
```

**Restore / rebuild the database** (new empty Postgres, e.g. a new Neon project):

```bash
cd web
export DATABASE_URL='<pooled connection string>'
pnpm db:setup                                     # schema only (idempotent, additive)
node scripts/ingest-myscheme.mjs plan             # dry run from the raw official files (see docs/DATA_PIPELINE.md)
node scripts/ingest-myscheme.mjs apply            # insert-only, backs up tables first
node scripts/parse-eligibility.mjs apply          # derive structured eligibility (backs up first)
```

Then set `DATABASE_URL` on Vercel (Production) and redeploy:

```bash
cd web
vercel env rm DATABASE_URL production --yes
vercel env add DATABASE_URL production --sensitive      # paste the connection string
vercel deploy --prod
```

The Vercel project is **not** git-connected, so merging to `master` does not deploy; run `vercel deploy --prod` from `web/`.

**Required production env vars:** `DATABASE_URL`, `AUTH_SECRET`, `GROQ_API_KEY`, `GEMINI_API_KEY` (advisor; without them it falls back to basic search answers), Cloudinary variables for the vault. Optional: `REDIS_URL`/`VALKEY_URL` (cache). Firebase web config has built-in defaults. In Firebase Console > Authentication > Settings > Authorized domains, add the Vercel domain or Google sign-in is blocked.

**Make an admin:** sign in once with Google, then `UPDATE users SET role='admin' WHERE email='<your email>';` (admin is never granted automatically).

**Mobile:** `cd mobile && pnpm install && pnpm typecheck && pnpm test`. The app defaults to the live API (`https://web-omega-six-40.vercel.app/api`); override with `EXPO_PUBLIC_API_URL`. Native builds are done on the Mac, not on the server.

---

## Architecture Evolution & Hosting Postmortem

**v1 (2025, Python; kept outside this repo as history)** — FastAPI modular monolith: SQLAlchemy, Alembic, Valkey caching, MinIO object storage, LangGraph chat orchestration. Fully tested (46 test files).

**The Hosting Pivot (2026-11)** — Free-tier Python hosting (Render/Fly/Koyeb) suffers from cold starts and sleeps after inactivity, resulting in broken demo URLs and high downtime. Rather than fighting fragile free hosting, the backend was ported into **Next.js 16 route handlers serverless on Vercel** (always-on, sub-second boot, zero infrastructure overhead) with cloud-managed PostgreSQL and Cloudinary replacing MinIO. Python is retained strictly where it shines: in developer-facing evaluation CLI benchmarks (`scripts/eval_advisor.py`).

---

## License

See [LICENSE](LICENSE).
