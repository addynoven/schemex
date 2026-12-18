// Applies db/schema.sql and imports knowledge/data/*.csv into Postgres.
// Usage: DATABASE_URL=... node scripts/db-setup.mjs   (idempotent; re-running refreshes scheme data)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../../knowledge/data");

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const [head, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
const load = (n) => parseCsv(fs.readFileSync(path.join(dataDir, n), "utf8"));
const num = (v) => (v === "" || Number.isNaN(Number(v)) ? null : Number(v));

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const client = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(fs.readFileSync(path.join(here, "../db/schema.sql"), "utf8"));
  const schemes = load("schemes.csv");
  const benefits = load("benefits.csv");
  const rules = load("eligibility_rules.csv");
  const docs = load("required_documents.csv");

  await client.query("BEGIN");
  await client.query("TRUNCATE benefits, eligibility_rules, required_documents, schemes RESTART IDENTITY CASCADE");
  const insertBatch = async (table, cols, rows, size = 500) => {
    for (let i = 0; i < rows.length; i += size) {
      const chunk = rows.slice(i, i + size);
      const params = [];
      const tuples = chunk.map((r) => `(${r.map((v) => { params.push(v); return `$${params.length}`; }).join(",")})`);
      await client.query(`INSERT INTO ${table} (${cols.join(",")}) VALUES ${tuples.join(",")}`, params);
    }
  };
  await insertBatch("schemes", ["id", "slug", "name", "ministry", "state", "category", "application_url", "description", "created_at", "updated_at"],
    schemes.map((s) => [Number(s.id), s.slug, s.title, s.ministry, s.state, s.category, s.application_url || null, s.description, s.last_verified_at || null, s.last_verified_at || null]));
  await client.query("SELECT setval(pg_get_serial_sequence('schemes','id'), (SELECT MAX(id) FROM schemes))");
  const idBySlug = new Map((await client.query("SELECT id, slug FROM schemes")).rows.map((r) => [r.slug, r.id]));
  const known = (r) => idBySlug.has(r.scheme_slug);
  await insertBatch("benefits", ["scheme_id", "title", "description", "amount", "benefit_type", "frequency"],
    benefits.filter(known).map((b) => [idBySlug.get(b.scheme_slug), b.title, b.details, num(b.amount_inr), b.benefit_type, b.frequency]));
  await insertBatch("eligibility_rules", ["scheme_id", "field_name", "operator", "rule_value", "description"],
    rules.filter(known).map((r) => [idBySlug.get(r.scheme_slug), r.field_name, r.operator, r.rule_value, r.description]));
  await insertBatch("required_documents", ["scheme_id", "document_name", "is_mandatory", "description"],
    docs.filter(known).map((d) => [idBySlug.get(d.scheme_slug), d.document_name, d.is_mandatory === "1" || d.is_mandatory.toLowerCase() === "true", d.description]));
  await client.query("COMMIT");

  for (const t of ["schemes", "benefits", "eligibility_rules", "required_documents"]) {
    const r = await client.query(`SELECT count(*)::int AS n FROM ${t}`);
    console.log(`${t}: ${r.rows[0].n}`);
  }
  // Score + quarantine junk so the app never shows it (see scripts/scheme-quality.mjs).
  execFileSync(process.execPath, [path.join(here, "scheme-quality.mjs"), "--apply"], { stdio: "inherit", env: process.env });
} catch (e) {
  await client.query("ROLLBACK").catch(() => {});
  throw e;
} finally {
  await client.end();
}
