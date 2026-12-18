// Dated full backup of the real catalog + a manifest of the raw official files (sha256), outside the repo.
//   node scripts/backup-real-data.mjs        (DB URL: DATABASE_URL or ~/.config/schemex-neon.url, never printed)
// Writes ~/backups/schemex/real-data-YYYY-MM-DD/{schemes,benefits,eligibility_rules,required_documents}.json (mode 600),
// raw-manifest.json (slug, bytes, sha256 per raw myscheme detail file) and counts.json. Read-only against the DB.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pg from "pg";

const stamp = new Date().toLocaleDateString("sv-SE");
const out = path.join(os.homedir(), "backups", "schemex", `real-data-${stamp}`);
fs.mkdirSync(out, { recursive: true, mode: 0o700 });
const url = process.env.DATABASE_URL ?? fs.readFileSync(path.join(os.homedir(), ".config", "schemex-neon.url"), "utf8").trim();
const c = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await c.connect();
const counts = {};
try {
  for (const t of ["schemes", "benefits", "eligibility_rules", "required_documents"]) {
    const rows = (await c.query(`SELECT * FROM ${t} ORDER BY id`)).rows;
    counts[t] = rows.length;
    fs.writeFileSync(path.join(out, `${t}.json`), JSON.stringify(rows), { mode: 0o600 });
  }
  counts.schemes_by_status = (await c.query("SELECT status, data_source, count(*)::int n FROM schemes GROUP BY 1,2 ORDER BY 1,2")).rows;
} finally { await c.end(); }

const rawDir = path.join(os.homedir(), "backups", "schemex", "myscheme-raw", "detail");
const manifest = fs.existsSync(rawDir)
  ? fs.readdirSync(rawDir).sort().map((f) => {
      const b = fs.readFileSync(path.join(rawDir, f));
      return { file: f, bytes: b.length, sha256: crypto.createHash("sha256").update(b).digest("hex") };
    })
  : [];
fs.writeFileSync(path.join(out, "raw-manifest.json"), JSON.stringify(manifest), { mode: 0o600 });
counts.raw_files = manifest.length;
fs.writeFileSync(path.join(out, "counts.json"), JSON.stringify(counts, null, 1), { mode: 0o600 });
console.log(`backup written: ${out}`);
console.log(JSON.stringify(counts));
