// One-off, owner-approved (2026-12-19): permanently delete the generated fake scheme set and its child rows.
//   node scripts/purge-fake-schemes.mjs plan|apply     (DB URL: DATABASE_URL or ~/.config/schemex-neon.url, never printed)
// A row is deleted ONLY if ALL of these provenance markers hold (never by name):
//   data_source = 'generated_template'  AND status = 'quarantined'  AND source_id IS NULL AND source_url IS NULL
//   AND quality_flags contains 'synthetic'  (set by the data-quality pass that identified them as generated)
// Real rows (data_source 'myscheme', including the 48 flagged ones) and curated rows are never matched.
// Safety: full backup of every affected table first, one transaction, abort + rollback if the expected counts differ.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pg from "pg";

const EXPECT = { schemes: 4126 };
const cmd = process.argv[2];
const url = process.env.DATABASE_URL ?? fs.readFileSync(path.join(os.homedir(), ".config", "schemex-neon.url"), "utf8").trim();
const c = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await c.connect();
const WHERE = `data_source = 'generated_template' AND status = 'quarantined' AND source_id IS NULL AND source_url IS NULL AND quality_flags LIKE '%synthetic%'`;
try {
  const ids = (await c.query(`SELECT id FROM schemes WHERE ${WHERE} ORDER BY id`)).rows.map((r) => r.id);
  const slugs = (await c.query(`SELECT slug FROM schemes WHERE ${WHERE}`)).rows.map((r) => r.slug);
  const kids = {};
  for (const t of ["benefits", "eligibility_rules", "required_documents"]) kids[t] = (await c.query(`SELECT count(*)::int n FROM ${t} WHERE scheme_id = ANY($1::int[])`, [ids])).rows[0].n;
  const saved = (await c.query("SELECT count(*)::int n FROM user_saved_schemes WHERE scheme_slug = ANY($1::text[])", [slugs])).rows[0].n;
  const other = (await c.query(`SELECT data_source, status, count(*)::int n FROM schemes WHERE NOT (${WHERE}) GROUP BY 1,2 ORDER BY 1,2`)).rows;
  console.log(JSON.stringify({ schemes_to_delete: ids.length, id_range: [ids[0], ids[ids.length - 1]], children: kids, user_saved_schemes_referencing: saved, kept: other }, null, 1));
  if (ids.length !== EXPECT.schemes) throw new Error(`expected ${EXPECT.schemes} rows, matched ${ids.length}: aborting`);
  if (cmd !== "apply") process.exit(0);

  const before = (await c.query("SELECT count(*)::int n FROM schemes WHERE status='active'")).rows[0].n;
  const dir = path.join(os.homedir(), "backups", "schemex");
  fs.mkdirSync(dir, { recursive: true });
  const backup = { deleted_scheme_ids: ids };
  for (const t of ["schemes", "benefits", "eligibility_rules", "required_documents", "user_saved_schemes"]) backup[t] = (await c.query(`SELECT * FROM ${t}`)).rows;
  const file = path.join(dir, `tables-before-purge-fake-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(backup), { mode: 0o600 });
  console.log(`backup written: ${file}`);

  await c.query("BEGIN");
  try {
    const del = {};
    for (const t of ["benefits", "eligibility_rules", "required_documents"]) del[t] = (await c.query(`DELETE FROM ${t} WHERE scheme_id = ANY($1::int[])`, [ids])).rowCount;
    del.schemes = (await c.query(`DELETE FROM schemes WHERE id = ANY($1::int[]) AND ${WHERE}`, [ids])).rowCount;
    const after = (await c.query("SELECT count(*)::int n FROM schemes WHERE status='active'")).rows[0].n;
    if (del.schemes !== EXPECT.schemes || after !== before) throw new Error(`count mismatch (deleted ${del.schemes}, active ${before} -> ${after}): rolling back`);
    await c.query("COMMIT");
    console.log("deleted:", JSON.stringify(del), `active schemes ${before} -> ${after}`);
  } catch (e) { await c.query("ROLLBACK"); throw e; }
  console.log("after:", JSON.stringify((await c.query("SELECT status, data_source, count(*)::int n FROM schemes GROUP BY 1,2 ORDER BY 1,2")).rows));
} finally { await c.end(); }
