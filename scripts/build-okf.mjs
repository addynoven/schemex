// Regenerates knowledge/ (OKF = Frictionless Data Package + Markdown scheme pages) from the REAL database.
//   node scripts/build-okf.mjs            build from the DB (URL: DATABASE_URL or ~/.config/schemex-neon.url; never printed)
//   node scripts/build-okf.mjs --check    offline: validate the committed package against its own datapackage.json (used by CI)
// Only active schemes are exported. Nothing is invented: required documents do not exist in the official source,
// so there is no required_documents resource; eligibility is the official text plus the rules the deterministic
// parser derived from it (with the clause as evidence).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { HISTORY } from "./lib/okf-history.mjs";
import { slugify, toCsv, validateResource, ministryKey, parseCsv } from "./lib/okf.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const K = path.join(root, "knowledge");
const check = process.argv.includes("--check");

const RESOURCES = [
  { name: "schemes", path: "data/schemes.csv", title: "Active schemes (official myscheme.gov.in records)", fields: [
    ["id", "integer", { required: true, unique: true }], ["slug", "string", { required: true, unique: true }], ["title", "string", { required: true }],
    ["ministry", "string"], ["state", "string", { required: true }], ["category", "string"], ["is_central", "integer", { enum: ["0", "1"] }],
    ["benefit_summary", "string"], ["rules_count", "integer"], ["application_url", "string"], ["source_url", "string"], ["description", "string"],
    ["eligibility_text", "string"], ["eligibility_parse_status", "string", { enum: ["structured", "partial", "needs_manual_check"] }], ["last_verified_at", "date"]], pk: "id" },
  { name: "eligibility_rules", path: "data/eligibility_rules.csv", title: "Structured eligibility rules derived from the official text", fields: [
    ["id", "integer", { required: true, unique: true }], ["scheme_slug", "string", { required: true }], ["field_name", "string", { required: true }],
    ["operator", "string", { required: true }], ["rule_value", "string", { required: true }], ["description", "string"], ["source", "string", { enum: ["parsed", "structured"] }],
    ["evidence", "string"]], pk: "id", fk: "scheme_slug" },
  { name: "benefits", path: "data/benefits.csv", title: "Official benefit text per scheme", fields: [
    ["id", "integer", { required: true, unique: true }], ["scheme_slug", "string", { required: true }], ["title", "string", { required: true }],
    ["benefit_type", "string"], ["details", "string"]], pk: "id", fk: "scheme_slug" },
  { name: "source_manifest", path: "data/source_manifest.csv", title: "Provenance: official record id, URL and sha256 of the raw file each scheme was built from", fields: [
    ["scheme_slug", "string", { required: true, unique: true }], ["source_id", "string"], ["source_url", "string", { required: true }], ["raw_sha256", "string"]], pk: "scheme_slug", fk: "scheme_slug" },
  { name: "ministries", path: "data/ministries.csv", title: "Ministries / departments with at least one active scheme", fields: [
    ["slug", "string", { required: true, unique: true }], ["name", "string", { required: true }], ["level", "string", { required: true, enum: ["central", "state"] }],
    ["schemes_count", "integer", { required: true }]], pk: "slug" },
].map((r) => ({
  name: r.name, path: r.path, profile: "tabular-data-resource", title: r.title, format: "csv", mediatype: "text/csv", encoding: "utf-8",
  schema: { fields: r.fields.map(([name, type, constraints]) => ({ name, type, ...(constraints ? { constraints } : {}) })), primaryKey: r.pk,
    ...(r.fk ? { foreignKeys: [{ fields: r.fk, reference: { resource: "schemes", fields: "slug" } }] } : {}) },
}));

if (check) {
  const problems = [];
  const dp = JSON.parse(fs.readFileSync(path.join(K, "datapackage.json"), "utf8"));
  if (dp.profile !== "data-package" || !dp.name || !dp.licenses?.length) problems.push("datapackage.json: missing profile/name/licenses");
  const tables = {};
  for (const r of dp.resources) {
    const text = fs.readFileSync(path.join(K, r.path), "utf8");
    problems.push(...validateResource(r, text));
    tables[r.name] = parseCsv(text).slice(1);
  }
  const slugs = new Set(tables.schemes.map((r) => r[1]));
  for (const r of dp.resources) {
    for (const fk of r.schema.foreignKeys ?? []) {
      const k = r.schema.fields.findIndex((f) => f.name === fk.fields);
      for (const row of tables[r.name]) if (!slugs.has(row[k])) problems.push(`${r.name}: ${fk.fields} ${row[k]} not in schemes`);
    }
  }
  const files = new Set();
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".md") && e.name !== "index.md" && files.add(e.name.slice(0, -3))));
  walk(path.join(K, "schemes"));
  if (files.size !== slugs.size || [...slugs].some((s) => !files.has(s))) problems.push(`schemes/: ${files.size} markdown pages vs ${slugs.size} rows in schemes.csv`);
  const idx = fs.readFileSync(path.join(K, "index.md"), "utf8");
  if (!idx.includes(`total_schemes: ${slugs.size}`)) problems.push("index.md: total_schemes does not match schemes.csv");
  const nf = (p) => fs.existsSync(path.join(K, p));
  for (const p of ["README.md", "_changelog.md", "documents/README.md"]) if (!nf(p)) problems.push(`missing ${p}`);
  if (problems.length) { console.error(`OKF check FAILED (${problems.length}):\n` + problems.slice(0, 30).join("\n")); process.exit(1); }
  console.log(`OKF check OK: ${slugs.size} schemes, ${tables.eligibility_rules.length} rules, ${tables.benefits.length} benefits, ${tables.ministries.length} ministries`);
  process.exit(0);
}

const require = createRequire(path.join(root, "web", "package.json"));
const pg = require("pg");
const url = process.env.DATABASE_URL ?? fs.readFileSync(path.join(os.homedir(), ".config", "schemex-neon.url"), "utf8").trim();
const c = new pg.Client({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false } });
await c.connect();
let schemes, rules, benefits;
try {
  schemes = (await c.query(`SELECT id, slug, name, ministry, state, category, tags, description, application_url, source_url, eligibility_text, exclusions_text,
      application_process, source_id, eligibility_parse_status, COALESCE(updated_at, created_at)::date::text AS last_verified_at FROM schemes WHERE status='active' ORDER BY id`)).rows;
  rules = (await c.query(`SELECT r.id, s.slug AS scheme_slug, r.field_name, r.operator, r.rule_value, r.description, r.source, r.evidence
      FROM eligibility_rules r JOIN schemes s ON s.id = r.scheme_id WHERE s.status='active' AND r.source IN ('parsed','structured') ORDER BY r.id`)).rows;
  benefits = (await c.query(`SELECT b.id, s.slug AS scheme_slug, b.title, b.benefit_type, b.description AS details
      FROM benefits b JOIN schemes s ON s.id = b.scheme_id WHERE s.status='active' ORDER BY b.id`)).rows;
} finally { await c.end(); }

// ministries: merge spelling variants, keep the most common spelling
const mm = new Map();
for (const s of schemes) {
  if (!s.ministry) continue;
  const level = s.state === "ALL_INDIA" ? "central" : "state";
  const k = `${level}|${ministryKey(s.ministry)}`;
  const e = mm.get(k) ?? { level, names: new Map(), n: 0 };
  e.names.set(s.ministry, (e.names.get(s.ministry) ?? 0) + 1); e.n++; mm.set(k, e);
}
const ministries = [...mm.values()].map((e) => {
  const name = [...e.names.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  return { slug: slugify(`${e.level === "state" ? "state-" : ""}${name}`), name, level: e.level, schemes_count: e.n };
}).sort((a, b) => a.slug.localeCompare(b.slug));
const msIndex = new Map(ministries.map((m) => [`${m.level}|${ministryKey(m.name)}`, m.slug]));
const ministrySlug = (s) => (s.ministry ? msIndex.get(`${s.state === "ALL_INDIA" ? "central" : "state"}|${ministryKey(s.ministry)}`) : null);

const bySlug = (rows) => rows.reduce((m, r) => (m.get(r.scheme_slug)?.push(r) ?? m.set(r.scheme_slug, [r]), m), new Map());
const rulesBy = bySlug(rules), benBy = bySlug(benefits);

const baselineFile = path.join(K, "data", "quality-baseline.json");
const baseline = fs.existsSync(baselineFile) ? fs.readFileSync(baselineFile, "utf8") : null;
fs.rmSync(K, { recursive: true, force: true });
for (const d of ["data", "schemes", "ministries", "documents"]) fs.mkdirSync(path.join(K, d), { recursive: true });
const one = (t, n = 300) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, n);

const schemeRows = schemes.map((s) => ({
  id: s.id, slug: s.slug, title: s.name, ministry: s.ministry ?? "", state: s.state, category: s.category ?? "", is_central: s.state === "ALL_INDIA" ? 1 : 0,
  benefit_summary: one(benBy.get(s.slug)?.[0]?.title ?? "", 200), rules_count: rulesBy.get(s.slug)?.length ?? 0, application_url: s.application_url ?? "",
  source_url: s.source_url ?? "", description: s.description ?? "", eligibility_text: s.eligibility_text ?? "",
  eligibility_parse_status: s.eligibility_parse_status ?? "needs_manual_check", last_verified_at: s.last_verified_at,
}));
// provenance manifest: sha256 of the raw official file (if the raw dump is present on this machine)
const rawDir = path.join(os.homedir(), "backups", "schemex", "myscheme-raw", "detail");
const shaById = new Map();
if (fs.existsSync(rawDir)) {
  for (const f of fs.readdirSync(rawDir)) {
    const b = fs.readFileSync(path.join(rawDir, f));
    const id = /"_id":"([0-9a-f]+)"/.exec(b.toString("utf8", 0, 4000))?.[1];
    if (id) shaById.set(id, crypto.createHash("sha256").update(b).digest("hex"));
  }
}
const prevManifest = new Map();
const prevFile = path.join(root, "knowledge", "data", "source_manifest.csv");
if (!shaById.size && fs.existsSync(prevFile)) for (const r of parseCsv(fs.readFileSync(prevFile, "utf8")).slice(1)) prevManifest.set(r[0], r[3]);
const manifest = schemes.filter((s) => s.source_url).map((s) => ({ scheme_slug: s.slug, source_id: s.source_id ?? "", source_url: s.source_url,
  raw_sha256: (s.source_id && shaById.get(s.source_id)) || prevManifest.get(s.slug) || "" }));
const tables = { source_manifest: manifest, schemes: schemeRows, eligibility_rules: rules.map((r) => ({ ...r, description: r.description ?? "", evidence: r.evidence ?? "" })), benefits: benefits.map((b) => ({ ...b, benefit_type: b.benefit_type ?? "", details: b.details ?? "" })), ministries };
if (baseline) fs.writeFileSync(baselineFile, baseline);
for (const r of RESOURCES) fs.writeFileSync(path.join(K, r.path), toCsv(r.schema.fields, tables[r.name]));

const yaml = (v) => JSON.stringify(v ?? "");
const dir = (s) => (s.state === "ALL_INDIA" ? path.join("central", slugify(s.category ?? "general")) : path.join("states", slugify(s.state)));
const counts = { central: new Map(), states: new Map() };
for (const s of schemes) {
  const d = dir(s);
  const [kind, sub] = d.split(path.sep);
  counts[kind].set(sub, (counts[kind].get(sub) ?? 0) + 1);
  fs.mkdirSync(path.join(K, "schemes", d), { recursive: true });
  const ms = ministrySlug(s);
  const rs = rulesBy.get(s.slug) ?? [];
  const tags = (s.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const body = [
    "---", 'type: "scheme"', `id: ${yaml(s.slug)}`, `slug: ${yaml(s.slug)}`, `title: ${yaml(s.name)}`, `ministry: ${yaml(s.ministry)}`,
    ...(ms ? [`ministry_ref: ${yaml(`../../../ministries/${ms}.md`)}`] : []),
    `government_level: ${yaml(kind === "central" ? "central" : "state")}`, `state: ${yaml(s.state)}`, `category: ${yaml(s.category)}`,
    `official_source: ${yaml(s.source_url)}`, `official_portal: ${yaml(s.application_url)}`, `eligibility_parse_status: ${yaml(s.eligibility_parse_status ?? "needs_manual_check")}`,
    `last_verified_at: ${yaml(s.last_verified_at)}`, "tags:", ...tags.map((t) => `  - ${yaml(t)}`), "---", "",
    `# ${s.name}`, "", "## 1. Overview", s.description || "_Not provided by the official source._", "",
    "## 2. Benefits", ...((benBy.get(s.slug) ?? []).map((b) => `**${b.title}**\n\n${b.details}`)), ...((benBy.get(s.slug) ?? []).length ? [] : ["_Not provided by the official source._"]), "",
    "## 3. Eligibility (official text)", s.eligibility_text || "_The official source does not list eligibility criteria._", "",
    `## 4. Machine-checkable criteria (derived, status: \`${s.eligibility_parse_status ?? "needs_manual_check"}\`)`,
    ...(rs.length ? rs.map((r) => `- \`${r.field_name} ${r.operator} ${r.rule_value}\` — ${r.description}${r.evidence && r.source === "parsed" ? ` _(from: “${one(r.evidence, 160)}”)_` : ""}`)
      : ["_No criterion could be extracted automatically. Read the official text above (needs manual check)._"]),
    ...(s.eligibility_parse_status === "partial" ? ["", "_The official text contains further conditions that are not listed here._"] : []), "",
    ...(s.exclusions_text ? ["## 5. Exclusions", s.exclusions_text, ""] : []),
    "## Application process", s.application_process || "_Not provided by the official source._", "",
    "## Required documents", "_Not published in the official source for this scheme; check the official page._", "",
  ].join("\n");
  fs.writeFileSync(path.join(K, "schemes", d, `${s.slug}.md`), body);
}
const byMinistry = new Map();
for (const s of schemes) { const k = ministrySlug(s); if (k) (byMinistry.get(k) ?? byMinistry.set(k, []).get(k)).push(s); }
for (const m of ministries) {
  const list = byMinistry.get(m.slug) ?? [];
  fs.writeFileSync(path.join(K, "ministries", `${m.slug}.md`), [
    "---", 'type: "ministry"', `id: ${yaml(m.slug)}`, `name: ${yaml(m.name)}`, `level: ${yaml(m.level)}`, `schemes_count: ${m.schemes_count}`, "---", "", `# ${m.name}`, "",
    `${m.schemes_count} active scheme(s):`, "", ...list.map((s) => `- [${s.name}](../schemes/${dir(s).split(path.sep).join("/")}/${s.slug}.md)`), ""].join("\n"));
}
fs.writeFileSync(path.join(K, "documents", "README.md"), [
  "# documents/", "",
  "Required-document lists are **not published** by the official source (myscheme.gov.in exposes eligibility, benefits and the",
  "application process, but no structured document list). The previous catalog's document lists were generated and were deleted.",
  "No document taxonomy is invented here; this folder stays empty until a real source exists.", ""].join("\n"));

const stat = schemes.reduce((a, s) => ((a[s.eligibility_parse_status ?? "needs_manual_check"] = (a[s.eligibility_parse_status ?? "needs_manual_check"] ?? 0) + 1), a), {});
const today = new Date().toLocaleDateString("sv-SE");
const table = (m) => ["| Folder | Schemes |", "| :--- | ---: |", ...[...m.entries()].sort().map(([k, n]) => `| ${k} | ${n} |`)].join("\n");
fs.writeFileSync(path.join(K, "index.md"), [
  "---", 'type: "index"', 'id: "okf-master-index"', `total_schemes: ${schemes.length}`, `total_central_categories: ${counts.central.size}`, `total_states: ${counts.states.size}`,
  `total_ministries: ${ministries.length}`, `last_updated: ${yaml(today)}`, "---", "", "# Open Knowledge Framework — master index", "",
  `${schemes.length} active schemes from official myscheme.gov.in records. Eligibility parse status: ` +
  ["structured", "partial", "needs_manual_check"].map((k) => `${stat[k] ?? 0} ${k}`).join(", ") + ".", "",
  "## Central schemes by category", table(counts.central), "", "## State / UT schemes", table(counts.states), ""].join("\n"));
fs.writeFileSync(path.join(K, "_changelog.md"), [
  "---", 'type: "changelog"', 'id: "okf-changelog"', `last_revision: ${yaml(today)}`, "---", "", "# OKF change log", "",
  "Every data change, newest first (rendered from `scripts/lib/okf-history.mjs`; counts below are from the latest build).", "",
  `## ${today} — build`, `- \`scripts/build-okf.mjs\`: ${schemes.length} active official schemes, ${rules.length} derived rules, ${benefits.length} benefits, ${ministries.length} ministries, ${manifest.length} provenance rows.`,
  `- Eligibility parse status: ${["structured", "partial", "needs_manual_check"].map((k) => `${stat[k] ?? 0} ${k}`).join(", ")}.`, "",
  ...HISTORY.flatMap((h) => [`## ${h.date} — ${h.title}`, ...h.lines.map((l) => `- ${l}`), ""])].join("\n"));

const dp = {
  profile: "data-package", name: "india-welfare-schemes-okf", title: "Indian Government Welfare Schemes (official myscheme.gov.in records)",
  description: `${schemes.length} active central and state schemes with official eligibility text, benefit text, application process and deterministic structured eligibility rules.`,
  version: "3.1.0", created: new Date().toISOString(), homepage: "https://github.com/addynoven/schemex",
  licenses: [{ name: "GODL-India", title: "Government Open Data License - India", path: "https://data.gov.in/government-open-data-license-india" }],
  sources: [{ title: "MyScheme.gov.in", path: "https://www.myscheme.gov.in" }], resources: RESOURCES,
};
fs.writeFileSync(path.join(K, "datapackage.json"), JSON.stringify(dp, null, 2) + "\n");
fs.writeFileSync(path.join(K, "README.md"), [
  "# Open Knowledge Framework (OKF) — Indian welfare scheme catalog", "",
  `> Frictionless Data Package v2 · ${schemes.length} active schemes · built from official myscheme.gov.in records · license: GODL-India`, "",
  "```text", "knowledge/", "├── datapackage.json         # Frictionless descriptor (schemas, keys, licenses)", "├── index.md                 # counts by central category / state",
  "├── _changelog.md", "├── data/", `│   ├── schemes.csv          # ${schemes.length} rows, incl. official eligibility_text + parse status`, `│   ├── eligibility_rules.csv # ${rules.length} derived rules with evidence`,
  `│   ├── benefits.csv         # ${benefits.length}`, `│   ├── source_manifest.csv  # provenance: official id, URL, raw sha256`, `│   └── ministries.csv       # ${ministries.length}`, "├── schemes/central/<category>/<slug>.md and schemes/states/<state>/<slug>.md", "├── ministries/<slug>.md", "└── documents/README.md      # no document data exists in the source", "```", "",
  "## Eligibility rules are derived, never guessed", "",
  "`eligibility_text` is the official text, untouched. `eligibility_rules.csv` holds rules extracted from it by a deterministic parser",
  "(`web/src/lib/eligibility-parser.ts`); every `parsed` rule carries the clause it came from in `evidence`; `structured` rules come from the scheme's",
  "state column. `eligibility_parse_status`:", "",
  `- \`structured\` (${stat.structured ?? 0}): every clause was turned into a rule.`, `- \`partial\` (${stat.partial ?? 0}): some rules extracted, other conditions only in the official text.`,
  `- \`needs_manual_check\` (${stat.needs_manual_check ?? 0}): nothing could be extracted reliably; read the official text. Never treat as "eligible for all".`, "",
  "## Required documents", "", "The official source publishes no document lists, so there is no `required_documents` resource.", "",
  "## Provenance and history", "", "`data/source_manifest.csv` gives the official record id, URL and sha256 of the raw file for each scheme. `_changelog.md` records every data change with counts and dates. How the data is produced: `docs/DATA_PIPELINE.md`; how the earlier generated catalog was found and removed: `docs/HISTORY.md`.", "",
  "## Rebuild and validate", "", "```bash", "node scripts/build-okf.mjs          # rebuild from the database (needs DATABASE_URL or ~/.config/schemex-neon.url)",
  "node scripts/build-okf.mjs --check  # offline validation against datapackage.json (also run in CI)", "frictionless validate knowledge/datapackage.json   # optional, official CLI", "```", ""].join("\n"));
console.log(`built knowledge/: ${schemes.length} schemes, ${rules.length} rules, ${benefits.length} benefits, ${ministries.length} ministries; parse status ${JSON.stringify(stat)}`);
