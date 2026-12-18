// Derive structured eligibility rules from official eligibility_text (deterministic parser, no LLM).
//   node scripts/parse-eligibility.mjs plan                 dry run: coverage numbers, no DB writes
//   node scripts/parse-eligibility.mjs apply                backs up schemes+eligibility_rules, then writes
// DB URL: DATABASE_URL, else the first line of ~/.config/schemex-neon.url. The URL is never printed.
// Scope: active schemes with data_source='myscheme'. eligibility_text is never modified. Re-runnable: only rows
// this script created (source IN ('parsed','structured')) are replaced; curated/legacy rules are untouched.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pg from "pg";
import { parseEligibility } from "../src/lib/eligibility-parser.ts";

const cmd = process.argv[2];
const url = process.env.DATABASE_URL ?? fs.readFileSync(path.join(os.homedir(), ".config", "schemex-neon.url"), "utf8").trim();
const client = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  const schemes = (await client.query(
    "SELECT id, slug, state, eligibility_text FROM schemes WHERE status='active' AND data_source='myscheme' ORDER BY id")).rows;
  const results = schemes.map((s) => ({ s, r: parseEligibility(s.eligibility_text, { state: s.state }) }));

  const cov = { total: results.length, with_text: 0, status: {}, rules_by_field: {}, schemes_with_field: {}, schemes_with_text_rule: 0 };
  for (const { s, r } of results) {
    if (s.eligibility_text?.trim()) cov.with_text++;
    cov.status[r.status] = (cov.status[r.status] ?? 0) + 1;
    const fields = new Set();
    for (const x of r.rules) { cov.rules_by_field[x.field_name] = (cov.rules_by_field[x.field_name] ?? 0) + 1; fields.add(x.field_name); }
    for (const f of fields) cov.schemes_with_field[f] = (cov.schemes_with_field[f] ?? 0) + 1;
    if (r.rules.some((x) => x.source === "parsed")) cov.schemes_with_text_rule++;
  }
  console.log(JSON.stringify(cov, null, 1));

  if (cmd === "apply") {
    const dir = path.join(os.homedir(), "backups", "schemex");
    fs.mkdirSync(dir, { recursive: true });
    const backup = {};
    for (const t of ["schemes", "eligibility_rules"]) backup[t] = (await client.query(`SELECT * FROM ${t}`)).rows;
    const file = path.join(dir, `tables-before-eligibility-parse-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    fs.writeFileSync(file, JSON.stringify(backup), { mode: 0o600 });
    console.log(`backup written: ${file}`);
    await client.query("BEGIN");
    try {
      const ids = schemes.map((s) => s.id);
      await client.query("DELETE FROM eligibility_rules WHERE scheme_id = ANY($1::int[]) AND source IN ('parsed','structured')", [ids]);
      const rows = results.flatMap(({ s, r }) => r.rules.map((x) => [s.id, x.field_name, x.operator, x.rule_value, x.description, x.source, x.evidence]));
      for (let i = 0; i < rows.length; i += 1000) {
        const c = rows.slice(i, i + 1000);
        await client.query(
          `INSERT INTO eligibility_rules (scheme_id, field_name, operator, rule_value, description, source, evidence)
           SELECT * FROM unnest($1::int[],$2::text[],$3::text[],$4::text[],$5::text[],$6::text[],$7::text[])`,
          [0, 1, 2, 3, 4, 5, 6].map((k) => c.map((row) => row[k])));
      }
      await client.query(
        `UPDATE schemes s SET eligibility_parse_status = v.status, eligibility_parse_reason = v.reason, eligibility_parsed_at = NOW()
         FROM unnest($1::int[],$2::text[],$3::text[]) AS v(id,status,reason) WHERE s.id = v.id`,
        [results.map(({ s }) => s.id), results.map(({ r }) => r.status), results.map(({ r }) => r.reason)]);
      // hand-authored schemes keep their rules; mark them so the engine treats them as fully specified
      await client.query("UPDATE schemes SET eligibility_parse_status='curated' WHERE data_source='curated' AND status='active' AND eligibility_parse_status IS NULL");
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK"); throw e; }
    console.log("after:", JSON.stringify((await client.query("SELECT eligibility_parse_status s, count(*)::int n FROM schemes WHERE status='active' GROUP BY 1 ORDER BY 1")).rows));
  }
} finally { await client.end(); }
