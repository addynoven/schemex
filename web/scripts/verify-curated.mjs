// One-off, owner-approved (2026-12-19): verify the 21 hand-written "curated" schemes against official myscheme data.
//   node scripts/verify-curated.mjs plan|apply      (DB URL: DATABASE_URL or ~/.config/schemex-neon.url, never printed)
// Outcome per curated row (decided by reading official data side by side, see docs/DATA_VERIFICATION.md):
//   fix        official counterpart exists on myscheme but is NOT in our DB -> overwrite the row in place with official
//              name/ministry/state/links/eligibility/benefit; drop hand-written rules, benefits and documents (they
//              contained limits that the official text does not state); parse-eligibility.mjs then re-derives rules.
//   duplicate  official counterpart is already an active row -> quarantine the curated copy (status='quarantined').
//   unverified no counterpart on myscheme -> quarantine. Nothing is deleted. Tables are backed up first.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pg from "pg";
import { mapScheme } from "./lib/myscheme-map.mjs";

const OFFICIAL = {
  "pm-kisan": "pm-kisan", "ignoaps-old-age-pension": "nsap-ignoaps", "pm-ujjwala-yojana": "pmuy2", "pm-mudra-yojana": "pmmy",
  "atal-pension-yojana": "apy", "pm-matru-vandana-yojana": "pmmvy", "mh-majhi-ladki-bahin": "mmlby",
  "mh-namo-shetkari-yojana": "namo-shetkari-mahasanman-nidhi-yojana", "ka-gruha-lakshmi-scheme": "gls", "ugc-research-grant-faculty": "rgisfm",
  // official counterpart already present as its own active row
  "ayushman-bharat-pmjay": "ab-pmjay", "pm-vishwakarma": "pmv", "pm-fasal-bima-yojana": "pmfby",
  "mp-ladli-behna-yojana": "cmlby", "mp-medhavi-vidyarthi-yojana": "mmvy",
};
// no counterpart anywhere in the 4,771 official records: sukanya-samriddhi-yojana, pmay-gramin, post-matric-scholarship (generic),
// mp-kisan-kalyan-yojana, ka-yuva-nidhi-scheme, mp-st-scholarship-class-9-10

const cmd = process.argv[2];
const rawDir = path.join(os.homedir(), "backups", "schemex", "myscheme-raw");
const url = process.env.DATABASE_URL ?? fs.readFileSync(path.join(os.homedir(), ".config", "schemex-neon.url"), "utf8").trim();
const c = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await c.connect();
try {
  const cur = (await c.query("SELECT id, slug, name, status FROM schemes WHERE data_source='curated' ORDER BY id")).rows;
  const index = JSON.parse(fs.readFileSync(path.join(rawDir, "index.json"), "utf8"));
  const plan = [];
  for (const s of cur) {
    const off = OFFICIAL[s.slug];
    if (!off) { plan.push({ s, action: "unverified" }); continue; }
    const present = (await c.query("SELECT id FROM schemes WHERE slug=$1 AND status='active'", [off])).rows[0];
    if (present && present.id !== s.id) { plan.push({ s, action: "duplicate", off }); continue; }
    const m = mapScheme(index[off], JSON.parse(fs.readFileSync(path.join(rawDir, "detail", `${off}.json`), "utf8")));
    plan.push({ s, action: "fix", off, m });
  }
  for (const p of plan) console.log(`${p.action.padEnd(10)} #${p.s.id} ${p.s.slug}${p.off ? ` <- official ${p.off}` : ""}`);
  console.log(JSON.stringify(plan.reduce((a, p) => ((a[p.action] = (a[p.action] ?? 0) + 1), a), {})));
  if (cmd !== "apply") process.exit(0);

  const dir = path.join(os.homedir(), "backups", "schemex");
  fs.mkdirSync(dir, { recursive: true });
  const backup = {};
  for (const t of ["schemes", "benefits", "eligibility_rules", "required_documents"]) backup[t] = (await c.query(`SELECT * FROM ${t}`)).rows;
  const file = path.join(dir, `tables-before-verify-curated-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(backup), { mode: 0o600 });
  console.log(`backup written: ${file}`);

  await c.query("BEGIN");
  try {
    for (const p of plan) {
      const id = p.s.id;
      if (p.action === "fix") {
        const m = p.m;
        await c.query(
          `UPDATE schemes SET name=$2, ministry=$3, state=$4, category=$5, tags=$6, description=$7, application_url=$8, official_website=$9,
             launch_date=$10, source_url=$11, source_id=$12, eligibility_text=$13, exclusions_text=$14, application_process=$15, unverified_fields='',
             data_source='myscheme', quality_flags=$16, quality_checked_at=NOW(), updated_at=NOW(), eligibility_parse_status=NULL WHERE id=$1`,
          [id, m.name, m.ministry, m.state, m.category, m.tags, m.description, m.application_url, m.official_website, m.launch_date,
            m.source_url, m.source_id, m.eligibility_text, m.exclusions_text, m.application_process, `verified_against_myscheme:${p.off}`]);
        for (const t of ["eligibility_rules", "required_documents", "benefits"]) await c.query(`DELETE FROM ${t} WHERE scheme_id=$1`, [id]);
        if (m.benefit) await c.query("INSERT INTO benefits (scheme_id,title,description,benefit_type) VALUES ($1,$2,$3,$4)", [id, m.benefit.title, m.benefit.description, m.benefit.benefit_type]);
      } else {
        await c.query("UPDATE schemes SET status='quarantined', quality_flags=$2, quality_checked_at=NOW(), updated_at=NOW() WHERE id=$1",
          [id, p.action === "duplicate" ? `duplicate_of_official:${p.off}` : "unverified_no_official_counterpart"]);
      }
    }
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK"); throw e; }
  console.log("after:", JSON.stringify((await c.query("SELECT status, data_source, count(*)::int n FROM schemes GROUP BY 1,2 ORDER BY 1,2")).rows));
} finally { await c.end(); }
