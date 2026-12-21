// Rebuilds the mobile app's bundled offline seed (mobile/assets/db/schemes.db) from the real database.
//   node scripts/build-mobile-db.mjs [out.db]       (DB URL: DATABASE_URL or ~/.config/schemex-neon.url, never printed)
// Same table layout the app expects (see mobile/src/core/database/local-db.ts). Only active schemes; the app then
// delta-syncs from /api/schemes/sync. Required documents / canonical documents are empty: the official source has none.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const out = process.argv[2] ?? path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../mobile/assets/db/schemes.db");
const url = process.env.DATABASE_URL ?? fs.readFileSync(path.join(os.homedir(), ".config", "schemex-neon.url"), "utf8").trim();
const c = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await c.connect();

function benefitType(title, desc, tags) {
  const t = `${title || ""} ${desc || ""} ${tags || ""}`.toLowerCase();
  if (/\b(loan|loans|micro-credit|mudra|interest subvention|working capital|credit guarantee|overdraft|collateral-free|lending|borrower)\b/.test(t)) return "loan";
  if (/\b(subsidy|subsidized|toolkit|tablet|laptop|solar pump|e-vehicle|tractor|housing|pucca house|construction|lpg|machinery|equipment|concession|rebate|food)\b/.test(t)) return "subsidy";
  return "cash_grant";
}
try {
  const schemes = (await c.query(`
    SELECT s.id, s.slug, s.name, s.ministry, s.state, s.category, s.tags, s.application_url, s.description,
      COALESCE(s.updated_at, s.created_at)::text AS last_verified_at,
      (SELECT b.title FROM benefits b WHERE b.scheme_id = s.id ORDER BY b.id LIMIT 1) AS bt,
      (SELECT b.description FROM benefits b WHERE b.scheme_id = s.id ORDER BY b.id LIMIT 1) AS bd,
      (SELECT count(*)::int FROM eligibility_rules r WHERE r.scheme_id = s.id) AS rules_count
    FROM schemes s WHERE s.status = 'active' ORDER BY s.id`)).rows;
  const rules = (await c.query("SELECT r.id, s.slug, r.field_name, r.operator, r.rule_value, r.description FROM eligibility_rules r JOIN schemes s ON s.id = r.scheme_id WHERE s.status='active' ORDER BY r.id")).rows;
  const benefits = (await c.query("SELECT b.id, s.slug, b.title, b.benefit_type, b.amount, b.frequency, b.description FROM benefits b JOIN schemes s ON s.id = b.scheme_id WHERE s.status='active' ORDER BY b.id")).rows;

  fs.rmSync(out, { force: true });
  const db = new DatabaseSync(out);
  db.exec(`
    CREATE TABLE schemes (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT, ministry TEXT, state TEXT, category TEXT, is_central INTEGER,
      benefit_summary TEXT, benefit_type TEXT, rules_count INTEGER, docs_count INTEGER, application_url TEXT, description TEXT, last_verified_at TEXT);
    CREATE TABLE eligibility_rules (id INTEGER PRIMARY KEY, scheme_slug TEXT, field_name TEXT, operator TEXT, rule_value TEXT, description TEXT);
    CREATE TABLE benefits (id INTEGER PRIMARY KEY, scheme_slug TEXT, title TEXT, benefit_type TEXT, amount_inr REAL, frequency TEXT, details TEXT);
    CREATE TABLE required_documents (id INTEGER PRIMARY KEY, scheme_slug TEXT, document_name TEXT, is_mandatory INTEGER, description TEXT);
    CREATE TABLE canonical_documents (id TEXT PRIMARY KEY, slug TEXT UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL, schemes_count INTEGER DEFAULT 0, overview TEXT, issuing_authorities TEXT);
    CREATE INDEX idx_schemes_slug ON schemes(slug); CREATE INDEX idx_schemes_category ON schemes(category);
    CREATE INDEX idx_schemes_state ON schemes(state); CREATE INDEX idx_schemes_benefit_type ON schemes(benefit_type);
    CREATE INDEX idx_rules_slug ON eligibility_rules(scheme_slug); CREATE INDEX idx_rules_field ON eligibility_rules(field_name);
    CREATE INDEX idx_benefits_slug ON benefits(scheme_slug); CREATE INDEX idx_docs_slug ON required_documents(scheme_slug);
    CREATE INDEX ix_canonical_docs_category ON canonical_documents (category); CREATE INDEX ix_canonical_docs_name ON canonical_documents (name);`);
  db.exec("BEGIN");
  const iS = db.prepare("INSERT INTO schemes VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
  for (const s of schemes)
    iS.run(s.id, s.slug, s.name, s.ministry ?? "", s.state, s.category ?? "General", s.state === "ALL_INDIA" ? 1 : 0,
      s.bt ? `${s.bt}: ${(s.bd ?? "").slice(0, 300)}` : (s.description ?? ""), benefitType(s.bt, s.bd, s.tags), s.rules_count, 0, s.application_url, s.description ?? "", s.last_verified_at);
  const iR = db.prepare("INSERT INTO eligibility_rules VALUES (?,?,?,?,?,?)");
  for (const r of rules) iR.run(r.id, r.slug, r.field_name, r.operator, r.rule_value, r.description ?? "");
  const iB = db.prepare("INSERT INTO benefits VALUES (?,?,?,?,?,?,?)");
  for (const b of benefits) iB.run(b.id, b.slug, b.title, b.benefit_type, b.amount === null ? null : Number(b.amount), b.frequency, b.description ?? "");
  db.exec("COMMIT");
  db.close();
  console.log(`wrote ${out}: ${schemes.length} schemes, ${rules.length} rules, ${benefits.length} benefits, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
} finally { await c.end(); }
