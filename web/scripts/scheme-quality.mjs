// Scheme data-quality tool.
//   node scripts/scheme-quality.mjs --csv [--enforce]      score knowledge/data/*.csv (no DB; used by CI)
//   DATABASE_URL=... node scripts/scheme-quality.mjs        DB dry run (default; writes nothing)
//   DATABASE_URL=... node scripts/scheme-quality.mjs --apply [--backup-dir DIR]
//        backs up the schemes table to a JSON file OUTSIDE the repo, then sets status/quality_* in one
//        transaction. Never deletes rows: junk is quarantined (status='quarantined'), reversible.
//   --check-urls   additionally HEAD-check application_url of would-be-published schemes (network).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scoreAll, summarize } from "./lib/scheme-quality.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../../knowledge/data");
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const opt = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; } else field += c;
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

function loadCsvSchemes() {
  const rd = (n) => (fs.existsSync(path.join(dataDir, n)) ? parseCsv(fs.readFileSync(path.join(dataDir, n), "utf8")) : []);
  const count = (rows) => rows.reduce((m, r) => m.set(r.scheme_slug, (m.get(r.scheme_slug) ?? 0) + 1), new Map());
  const b = count(rd("benefits.csv")), e = count(rd("eligibility_rules.csv")), d = count(rd("required_documents.csv"));
  return rd("schemes.csv").map((s) => ({
    id: Number(s.id), slug: s.slug, name: s.title, ministry: s.ministry, state: s.state, category: s.category,
    application_url: s.application_url, description: s.description,
    benefits: b.get(s.slug) ?? 0, rules: e.get(s.slug) ?? 0, docs: d.get(s.slug) ?? 0,
  }));
}

async function checkUrls(results) {
  const urls = [...new Set(results.filter((r) => r.publish).map((r) => r.scheme.application_url).filter(Boolean))];
  const bad = new Set();
  for (const u of urls) {
    try {
      let res = await fetch(u, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(15000) });
      if (res.status === 405 || res.status === 403) res = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(15000) });
      if (res.status >= 400 && res.status !== 403) bad.add(u);
    } catch { bad.add(u); }
  }
  for (const r of results) if (r.publish && bad.has(r.scheme.application_url)) r.soft.push("url_unreachable"), r.flags.push("url_unreachable");
  console.log(`url check: ${urls.length} checked, ${bad.size} unreachable (flagged, not hidden)`);
}

const out = (o) => console.log(JSON.stringify(o, null, 2));

if (has("--csv") && !fs.existsSync(path.join(dataDir, "schemes.csv"))) {
  console.log("no knowledge/data/schemes.csv (catalog not generated yet): nothing to score");
} else if (has("--csv")) {
  const results = scoreAll(loadCsvSchemes());
  const sum = summarize(results);
  out(sum);
  if (has("--enforce")) {
    // Ratchet: the quarantined count may never grow and the published count may never shrink.
    const base = JSON.parse(fs.readFileSync(path.join(dataDir, "quality-baseline.json"), "utf8"));
    const problems = [];
    if (sum.quarantined > base.max_quarantined) problems.push(`quarantined ${sum.quarantined} > baseline ${base.max_quarantined}: new junk rows were added`);
    if (sum.published < base.min_published) problems.push(`published ${sum.published} < baseline ${base.min_published}`);
    if (problems.length) { console.error("DATA QUALITY FAILED:\n" + problems.join("\n")); process.exit(1); }
    console.log("data quality ratchet OK");
  }
} else {
  const { default: pg } = await import("pg");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const client = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    const { rows } = await client.query(`
      SELECT s.*,
        (SELECT count(*)::int FROM benefits WHERE scheme_id = s.id) AS benefits,
        (SELECT count(*)::int FROM eligibility_rules WHERE scheme_id = s.id) AS rules,
        (SELECT count(*)::int FROM required_documents WHERE scheme_id = s.id) AS docs
      FROM schemes s ORDER BY s.id`);
    // Safety: official myscheme rows are never re-scored or re-labelled by this script (it was written for the generated catalog).
    const results = scoreAll(rows.filter((r) => r.data_source !== "myscheme"));
    if (has("--check-urls")) await checkUrls(results);
    const sum = summarize(results);
    const before = rows.reduce((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
    out({ mode: has("--apply") ? "apply" : "dry-run", before_status: before, ...sum });
    out({ sample_published: results.filter((r) => r.publish).slice(0, 5).map((r) => [r.scheme.id, r.scheme.name, r.score]) });
    out({ sample_quarantined: results.filter((r) => !r.publish).slice(0, 5).map((r) => [r.scheme.id, r.scheme.name, r.flags.join(",")]) });
    if (has("--apply")) {
      const dir = opt("--backup-dir") ?? path.join(os.homedir(), "backups", "schemex");
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `schemes-before-quality-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
      fs.writeFileSync(file, JSON.stringify(rows.map(({ benefits, rules, docs, ...s }) => s)), { mode: 0o600 });
      console.log(`backup written: ${file} (${rows.length} rows)`);
      await client.query("BEGIN");
      const cols = { id: [], status: [], score: [], flags: [], src: [] };
      for (const r of results) {
        const synthetic = r.hard.some((h) => h.startsWith("synthetic") || h === "phase_clone_name");
        cols.id.push(r.scheme.id); cols.status.push(r.publish ? "active" : "quarantined"); cols.score.push(r.score);
        cols.flags.push(r.flags.join(","));
        const prev = r.scheme.data_source;
        cols.src.push(synthetic ? "generated_template" : prev && prev !== "generated_template" ? prev : "curated");
      }
      await client.query( // one round trip instead of one per row
        `UPDATE schemes s SET status=v.status, quality_score=v.score, quality_flags=v.flags, data_source=v.src, quality_checked_at=NOW()
         FROM unnest($1::int[],$2::text[],$3::int[],$4::text[],$5::text[]) AS v(id,status,score,flags,src) WHERE s.id=v.id`,
        [cols.id, cols.status, cols.score, cols.flags, cols.src]);
      await client.query("COMMIT");
      const after = await client.query("SELECT status, count(*)::int n FROM schemes GROUP BY 1");
      out({ after_status: after.rows });
    }
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}
