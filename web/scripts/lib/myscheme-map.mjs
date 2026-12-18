// Maps raw myscheme.gov.in API payloads (list hit + detail) to our scheme record. Pure functions, no I/O.
// Nothing is inferred: amounts are never parsed, eligibility stays official free text (no structured rules).

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
export function decodeEntities(s) {
  let out = String(s ?? "");
  for (let i = 0; i < 3; i++) { // payloads are sometimes double-encoded (&amp;quot;)
    const next = out.replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (m) => ENTITIES[m]);
    if (next === out) break;
    out = next;
  }
  return out;
}
export const cleanText = (s, max = 6000) =>
  decodeEntities(s).replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);

const CATEGORY_RULES = [
  [/agricultur|farm|rural|fisher|animal|dairy/i, "Agriculture"],
  [/educat|scholar|learning|school/i, "Education"],
  [/women|child|girl/i, "Women & Child"],
  [/health|medic|wellness/i, "Healthcare"],
  [/housing|shelter|urban|land/i, "Housing"],
  [/skill|employ|labou?r|work/i, "Employment & Skills"],
  [/business|entrepreneur|financ|bank|insurance|loan/i, "Business & Finance"],
  [/social|welfare|empower|disab|minorit|senior|pension|sports|transport|travel|utilit|public safety|science|tourism|culture|art/i, "Social Welfare"],
];
export function mapCategory(labels) {
  const text = (labels ?? []).join(" | ");
  for (const [re, cat] of CATEGORY_RULES) if (re.test(text)) return cat;
  return "General";
}

const STATE_FIX = { "Jammu & Kashmir": "Jammu and Kashmir", "Andaman & Nicobar Islands": "Andaman and Nicobar Islands" };
export function mapState(level, beneficiaryState) {
  if (String(level ?? "").toLowerCase() === "central") return "ALL_INDIA";
  const st = (beneficiaryState ?? []).find((x) => x && x !== "All");
  return st ? (STATE_FIX[st] ?? st) : "ALL_INDIA";
}

/** Flatten myscheme rich-text node trees (slate-like) to plain text. */
export function nodesToText(nodes) {
  const walk = (n) => {
    if (Array.isArray(n)) return n.map(walk).join("");
    if (!n || typeof n !== "object") return "";
    if (typeof n.text === "string") return n.text;
    const inner = walk(n.children ?? []);
    return ["paragraph", "list_item", "ul_list", "ol_list", "align_justify"].includes(n.type) ? inner + "\n" : inner;
  };
  return cleanText(walk(nodes));
}

const validDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d ?? "") && !Number.isNaN(Date.parse(d)) ? d : null);

/** @param {any} hit list item fields  @param {any} detail detail `data`  @param {string} today ISO date */
export function mapScheme(hit, detail, today = new Date().toISOString().slice(0, 10)) {
  const en = detail?.en ?? {};
  const b = en.basicDetails ?? {};
  const c = en.schemeContent ?? {};
  const slug = detail?.slug ?? hit?.slug;
  const name = cleanText(b.schemeName ?? hit?.schemeName, 300);
  const proc = (en.applicationProcess ?? [])[0] ?? {};
  const modes = (en.applicationProcess ?? []).map((p) => p.mode).filter(Boolean);
  const sourceUrl = `https://www.myscheme.gov.in/schemes/${slug}`;
  const appUrl = (en.applicationProcess ?? []).map((p) => p.url).find((u) => /^https?:\/\//i.test(u ?? "")) ?? null;
  const benefitText = cleanText(c.benefits_md ?? nodesToText(c.benefits));
  const close = validDate(hit?.schemeCloseDate);
  return {
    source_id: detail?._id ?? null,
    slug,
    name,
    // state schemes have a nodal department instead of a ministry
    ministry: cleanText(b.nodalMinistryName?.label ?? hit?.nodalMinistryName ?? b.nodalDepartmentName?.label, 200) || null,
    state: mapState(b.level?.value ?? hit?.level, hit?.beneficiaryState),
    category: mapCategory((b.schemeCategory ?? []).map((x) => x.label).concat(hit?.schemeCategory ?? [])),
    tags: (b.tags ?? hit?.tags ?? []).join(", "),
    description: cleanText(c.briefDescription ?? hit?.briefDescription, 2000),
    application_url: appUrl,
    official_website: sourceUrl,
    source_url: sourceUrl,
    launch_date: validDate(b.schemeOpenDate),
    close_date: close,
    closed: close !== null && close < today,
    eligibility_text: cleanText(en.eligibilityCriteria?.eligibilityDescription_md ?? nodesToText(en.eligibilityCriteria?.eligibilityDescription)),
    exclusions_text: cleanText(c.exclusions_md ?? nodesToText(c.exclusions)),
    application_process: cleanText(modes.length ? `Mode: ${[...new Set(modes)].join(", ")}\n\n${proc.process_md ?? nodesToText(proc.process)}` : proc.process_md ?? ""),
    benefit: benefitText ? { title: cleanText(c.benefitTypes?.label ?? "Benefits", 200), description: benefitText, benefit_type: c.benefitTypes?.label ?? null } : null,
    // Fields filled by AI/inference would be listed here. This importer uses none.
    unverified_fields: "",
  };
}
