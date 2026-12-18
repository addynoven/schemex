// Scheme data-quality rules. Single implementation shared by the DB script, the CSV CI check and tests.
// A scheme is PUBLISHED only if it has no hard flag and score >= PUBLISH_THRESHOLD.
// Hard flags mean the record is synthetic/garbled: it is quarantined (hidden), never deleted.

export const PUBLISH_THRESHOLD = 70;

// Fingerprints of the fabricating v1 generator (backend/app/modules/ingestion/crawler.py,
// archived in git history): state x theme x "Phase-N" clones with invented URLs and rules.
const SYNTHETIC_DESCRIPTION = [
  /^Central flagship program:/i,
  /Implemented by .+ government for citizen welfare\.?$/i,
];
const SYNTHETIC_URL = [/serviceonline\.gov\.in\/[a-z-]+\/?$/i, /dbtbharat\.gov\.in\/schemes\//i];
const PLACEHOLDER_NAME = /\b(lorem|ipsum|untitled|placeholder|dummy|test scheme|sample scheme|todo|tbd|n\/a)\b/i;
// Scraper boilerplate captured as a title (e.g. id 4148 "You need to sign in before applying for schemes").
const SCRAPER_BOILERPLATE = /^(you need to|please |sign in|log ?in|loading|page not found|404|access denied|enable javascript|cookie|something went wrong|it seems)/i;
// Official non-gov.in portals of real central schemes (curated allowlist).
const OFFICIAL_HOST_ALLOWLIST = new Set(["udyamimitra.in", "npscra.nsdl.co.in", "www.udyamimitra.in"]);
const MOJIBAKE = /[�]|Ã.|â€/;
const GOV_HOST = /(^|\.)(gov\.in|nic\.in|india\.gov\.in|ac\.in|gov)$/i;

export const normalizeName = (name) =>
  String(name ?? "").toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, " ").trim();

export function isGovUrl(url) {
  try {
    const u = new URL(url);
    if (OFFICIAL_HOST_ALLOWLIST.has(u.hostname)) return true;
    return (u.protocol === "https:" || u.protocol === "http:") && GOV_HOST.test(u.hostname);
  } catch {
    return false;
  }
}

/**
 * @param {{name?:string, description?:string, ministry?:string, state?:string, category?:string,
 *          application_url?:string, official_website?:string,
 *          benefits?:number, rules?:number, docs?:number}} s
 * @returns {{score:number, hard:string[], soft:string[], flags:string[], publish:boolean}}
 */
export function scoreScheme(s) {
  const hard = [];
  const soft = [];
  const name = String(s.name ?? "").trim();
  const desc = String(s.description ?? "").trim();
  const url = s.application_url || s.official_website || "";
  let score = 0;

  // name (15)
  if (name.length < 5 || name.length > 160) hard.push("bad_name_length");
  else if (/\bPhase[- ]?\d+\b/i.test(name)) hard.push("phase_clone_name");
  else if (SCRAPER_BOILERPLATE.test(name)) hard.push("scraper_boilerplate_name");
  else if (PLACEHOLDER_NAME.test(name)) hard.push("placeholder_name");
  else if (MOJIBAKE.test(name)) hard.push("garbled_name");
  else score += 15;

  // provenance: synthetic template fingerprints
  if (SYNTHETIC_DESCRIPTION.some((r) => r.test(desc))) hard.push("synthetic_description");
  if (SYNTHETIC_URL.some((r) => r.test(url))) hard.push("synthetic_url");

  // description (15)
  if (desc.length >= 60 && !MOJIBAKE.test(desc)) score += 15;
  else soft.push("short_description");

  if (s.ministry?.trim()) score += 10; else soft.push("missing_ministry");
  if (s.category?.trim() && s.category !== "General") score += 5; else soft.push("missing_or_generic_category");
  if (s.state?.trim()) score += 5; else soft.push("missing_state");

  // official URL (20)
  if (!url) soft.push("missing_url");
  else if (!isGovUrl(url)) soft.push("non_gov_url");
  else score += 20;

  if ((s.benefits ?? 0) > 0) score += 10; else soft.push("no_benefits");
  if ((s.rules ?? 0) > 0 || String(s.eligibility_text ?? "").trim().length >= 20) score += 10; else soft.push("no_eligibility_rules");
  if ((s.docs ?? 0) > 0) score += 10; else soft.push("no_documents");

  return { score, hard, soft, flags: [...hard, ...soft], publish: hard.length === 0 && score >= PUBLISH_THRESHOLD };
}

/** Scores every scheme and flags duplicate names (best score wins; others get hard flag duplicate_name). */
export function scoreAll(schemes) {
  const results = schemes.map((s) => ({ scheme: s, ...scoreScheme(s) }));
  const byName = new Map();
  for (const r of results) {
    if (r.hard.length) continue;
    const k = normalizeName(r.scheme.name);
    const best = byName.get(k);
    if (!best || r.score > best.score) {
      if (best) markDup(best);
      byName.set(k, r);
    } else markDup(r);
  }
  return results;
}
function markDup(r) {
  r.hard.push("duplicate_name");
  r.flags.unshift("duplicate_name");
  r.publish = false;
}

export function summarize(results) {
  const flags = {};
  for (const r of results) for (const f of r.flags) flags[f] = (flags[f] ?? 0) + 1;
  const published = results.filter((r) => r.publish).length;
  return { total: results.length, published, quarantined: results.length - published, flags };
}
