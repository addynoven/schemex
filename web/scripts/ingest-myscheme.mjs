// Ingest official scheme data from myscheme.gov.in (public site API; robots.txt allows crawling).
//   node scripts/ingest-myscheme.mjs fetch [--raw-dir DIR] [--limit N] [--delay-ms 2000]
//        polite serial crawler: list pages then one detail request per slug, resumable, raw JSON saved
//        OUTSIDE the repo (default ~/backups/schemex/myscheme-raw). Pauses/stops if free RAM < 4.5 GB.
//        Run as: nice -n 19 node scripts/ingest-myscheme.mjs fetch
//   node scripts/ingest-myscheme.mjs plan [--raw-dir DIR]        dry run: map + score + dedupe, prints counts + 20 samples
//   DATABASE_URL=... node scripts/ingest-myscheme.mjs apply      backs up 4 tables, inserts NEW schemes only (never deletes/overwrites)
// The public API key is the one the website itself ships to every browser; pass it via MYSCHEME_API_KEY
// (or --key-file). It is never stored in the repo.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { mapScheme } from "./lib/myscheme-map.mjs";
import { scoreAll, normalizeName, summarize } from "./lib/scheme-quality.mjs";

const [cmd, ...rest] = process.argv.slice(2);
const opt = (f, d) => (rest.includes(f) ? rest[rest.indexOf(f) + 1] : d);
const rawDir = opt("--raw-dir", path.join(os.homedir(), "backups", "schemex", "myscheme-raw"));
const delayMs = Number(opt("--delay-ms", 2000));
const limit = Number(opt("--limit", Infinity));
const MIN_FREE_MB = 4608;
const API = "https://api.myscheme.gov.in";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freeMb() {
  const m = fs.readFileSync("/proc/meminfo", "utf8").match(/MemAvailable:\s+(\d+) kB/);
  return m ? Number(m[1]) / 1024 : Infinity;
}
async function guardRam() {
  for (let i = 0; freeMb() < MIN_FREE_MB; i++) {
    if (i >= 30) { console.error(`stopping: free RAM ${Math.round(freeMb())} MB < ${MIN_FREE_MB} MB for 5 min`); process.exit(2); }
    console.error(`free RAM ${Math.round(freeMb())} MB < ${MIN_FREE_MB} MB, pausing 10s`);
    await sleep(10000);
  }
}
function apiKey() {
  const f = opt("--key-file");
  const k = process.env.MYSCHEME_API_KEY ?? (f ? fs.readFileSync(f, "utf8") : "");
  if (!k.trim()) throw new Error("MYSCHEME_API_KEY (or --key-file) is required");
  return k.trim();
}
async function get(url, key, tries = 4) {
  for (let a = 1; a <= tries; a++) {
    await guardRam();
    const res = await fetch(url, {
      headers: { "x-api-key": key, origin: "https://www.myscheme.gov.in", "user-agent": "schemex-ingest/1.0 (polite; contact via repo)" },
      signal: AbortSignal.timeout(30000),
    }).catch(() => null);
    if (res?.ok) return res.json();
    if (res && (res.status === 401 || res.status === 403)) throw new Error(`blocked: HTTP ${res.status} (stopping, not retrying)`);
    await sleep(delayMs * a * 2);
  }
  throw new Error(`failed after retries: ${url.replace(/key=.*/, "")}`);
}

async function fetchAll() {
  const key = apiKey();
  fs.mkdirSync(path.join(rawDir, "detail"), { recursive: true, mode: 0o700 });
  const indexFile = path.join(rawDir, "index.json");
  let index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, "utf8")) : null;
  if (!index) {
    index = {};
    const size = 50;
    for (let from = 0; ; from += size) {
      const j = await get(`${API}/search/v6/schemes?lang=en&q=%5B%5D&keyword=&sort=schemename-asc&from=${from}&size=${size}`, key);
      const items = j.data?.hits?.items ?? [];
      for (const it of items) index[it.fields.slug] = { id: it.id, ...it.fields };
      console.log(`list from=${from} total=${j.data?.hits?.page?.total} got=${Object.keys(index).length}`);
      if (items.length < size) break;
      await sleep(delayMs);
    }
    fs.writeFileSync(indexFile, JSON.stringify(index));
  }
  const slugs = Object.keys(index);
  let done = 0, fetched = 0;
  for (const slug of slugs) {
    const f = path.join(rawDir, "detail", `${slug.replace(/[^\w.-]/g, "_")}.json`);
    if (fs.existsSync(f)) { done++; continue; }
    if (fetched >= limit) break;
    const j = await get(`${API}/schemes/v6/public/schemes?slug=${encodeURIComponent(slug)}&lang=en`, key);
    fs.writeFileSync(f, JSON.stringify(j.data));
    fetched++; done++;
    if (fetched % 25 === 0) console.log(`details ${done}/${slugs.length}`);
    await sleep(delayMs);
  }
  console.log(`fetch finished: ${done}/${slugs.length} detail files in ${rawDir}`);
}

function loadMapped() {
  const index = JSON.parse(fs.readFileSync(path.join(rawDir, "index.json"), "utf8"));
  const out = [];
  let missing = 0;
  for (const [slug, hit] of Object.entries(index)) {
    const f = path.join(rawDir, "detail", `${slug.replace(/[^\w.-]/g, "_")}.json`);
    if (!fs.existsSync(f)) { missing++; continue; }
    out.push(mapScheme(hit, JSON.parse(fs.readFileSync(f, "utf8"))));
  }
  return { mapped: out, missing, listed: Object.keys(index).length };
}

async function withDb(fn) {
  const { default: pg } = await import("pg");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const client = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
  await client.connect();
  try { return await fn(client); } finally { await client.end(); }
}

/** Score new records, drop ones already present (slug or normalized name), dedupe among themselves. */
function plan(mapped, existing) {
  const haveSlug = new Set(existing.map((e) => e.slug));
  const haveName = new Set(existing.map((e) => normalizeName(e.name)));
  const skipped = { existing_slug: 0, existing_name: 0 };
  const fresh = [];
  for (const m of mapped) {
    if (haveSlug.has(m.slug)) { skipped.existing_slug++; continue; }
    if (haveName.has(normalizeName(m.name))) { skipped.existing_name++; continue; }
    fresh.push(m);
  }
  const results = scoreAll(fresh.map((m) => ({ ...m, benefits: m.benefit ? 1 : 0, rules: 0, docs: 0 })));
  for (const r of results) {
    if (r.scheme.closed) { r.flags.push("closed_scheme"); r.publish = false; }
  }
  return { results, skipped };
}

function report(mapped, missing, listed, results, skipped) {
  const sum = summarize(results);
  console.log(JSON.stringify({ listed, detail_missing: missing, mapped: mapped.length, skipped_existing: skipped, ...sum,
    with_eligibility_text: results.filter((r) => r.scheme.eligibility_text).length,
    closed: results.filter((r) => r.scheme.closed).length,
    by_category: results.filter((r) => r.publish).reduce((m, r) => ((m[r.scheme.category] = (m[r.scheme.category] ?? 0) + 1), m), {}) }, null, 1));
  const pub = results.filter((r) => r.publish);
  const step = Math.max(1, Math.floor(pub.length / 20));
  console.log("20 samples (id, name | ministry | state | category | score):");
  for (let i = 0, n = 0; i < pub.length && n < 20; i += step, n++) {
    const s = pub[i].scheme;
    console.log(`- ${s.slug} | ${s.name} | ${s.ministry} | ${s.state} | ${s.category} | ${pub[i].score} | eligibility_text: ${s.eligibility_text ? "yes" : "no"}`);
  }
}

if (cmd === "fetch") await fetchAll();
else if (cmd === "plan") {
  const { mapped, missing, listed } = loadMapped();
  let existing = [];
  if (process.env.DATABASE_URL) existing = await withDb(async (c) => (await c.query("SELECT slug, name FROM schemes")).rows);
  else console.log("(no DATABASE_URL: skipping dedupe against existing DB rows)");
  const { results, skipped } = plan(mapped, existing);
  report(mapped, missing, listed, results, skipped);
} else if (cmd === "apply") {
  const { mapped, missing, listed } = loadMapped();
  await withDb(async (c) => {
    const existing = (await c.query("SELECT slug, name FROM schemes")).rows;
    const { results, skipped } = plan(mapped, existing);
    report(mapped, missing, listed, results, skipped);
    const dir = opt("--backup-dir", path.join(os.homedir(), "backups", "schemex"));
    fs.mkdirSync(dir, { recursive: true });
    const backup = {};
    for (const t of ["schemes", "benefits", "eligibility_rules", "required_documents"]) backup[t] = (await c.query(`SELECT * FROM ${t}`)).rows;
    const file = path.join(dir, `tables-before-myscheme-ingest-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    fs.writeFileSync(file, JSON.stringify(backup), { mode: 0o600 });
    console.log(`backup written: ${file}`);
    await c.query("BEGIN");
    try {
      const cols = ["slug","name","ministry","state","category","tags","description","status","application_url","official_website","launch_date",
        "source_url","source_id","eligibility_text","exclusions_text","application_process","unverified_fields","quality_score","quality_flags"];
      const types = ["text","text","text","text","text","text","text","text","text","text","date","text","text","text","text","text","text","int","text"];
      for (let i = 0; i < results.length; i += 500) { // batched: one round trip per 500 rows
        const chunk = results.slice(i, i + 500);
        const vals = chunk.map(({ scheme: s, publish, score, flags }) => [s.slug, s.name, s.ministry, s.state, s.category, s.tags, s.description,
          publish ? "active" : "quarantined", s.application_url, s.official_website, s.launch_date, s.source_url, s.source_id,
          s.eligibility_text, s.exclusions_text, s.application_process, s.unverified_fields, score, flags.join(",")]);
        const arrays = cols.map((_, k) => vals.map((v) => v[k]));
        const ins = await c.query(
          `INSERT INTO schemes (${cols.join(",")},data_source,quality_checked_at)
           SELECT ${cols.map((n) => "v." + n).join(",")}, 'myscheme', NOW()
           FROM unnest(${cols.map((_, k) => `$${k + 1}::${types[k]}[]`).join(",")}) AS v(${cols.join(",")})
           ON CONFLICT (slug) DO NOTHING RETURNING id, slug`, arrays);
        const idBySlug = new Map(ins.rows.map((r) => [r.slug, r.id]));
        const ben = chunk.filter((r) => r.scheme.benefit && idBySlug.has(r.scheme.slug));
        if (ben.length)
          await c.query(
            "INSERT INTO benefits (scheme_id,title,description,benefit_type) SELECT * FROM unnest($1::int[],$2::text[],$3::text[],$4::text[])",
            [ben.map((r) => idBySlug.get(r.scheme.slug)), ben.map((r) => r.scheme.benefit.title), ben.map((r) => r.scheme.benefit.description), ben.map((r) => r.scheme.benefit.benefit_type)]);
      }
      await c.query("COMMIT");
    } catch (e) { await c.query("ROLLBACK"); throw e; }
    console.log("after:", JSON.stringify((await c.query("SELECT status, data_source, count(*)::int n FROM schemes GROUP BY 1,2 ORDER BY 1,2")).rows));
  });
} else {
  console.error("usage: ingest-myscheme.mjs fetch|plan|apply");
  process.exit(1);
}
