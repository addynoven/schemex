// Applies db/schema.sql (idempotent, additive: CREATE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS).
// Usage: DATABASE_URL=... node scripts/db-setup.mjs
// It no longer imports any CSV and never truncates: the old fake catalog is gone (2026-12-19). To load real scheme
// data into an empty database use `node scripts/ingest-myscheme.mjs apply`, then `node scripts/parse-eligibility.mjs apply`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const client = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(fs.readFileSync(path.join(here, "../db/schema.sql"), "utf8"));
  const r = await client.query("SELECT count(*)::int AS n FROM schemes");
  console.log(`schema applied; schemes: ${r.rows[0].n}`);
} finally {
  await client.end();
}
