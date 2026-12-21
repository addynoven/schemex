// Deterministic parser: official eligibility prose (myscheme.gov.in) -> structured rules.
//
// Principles (see docs/ELIGIBILITY_PARSING.md):
//  * Pure and deterministic: no LLM, no I/O. Same text in, same rules out.
//  * Conservative: a rule is only emitted when a clause states it unambiguously about the applicant.
//    Anything ambiguous (alternatives, third parties, conflicting values, multi-track schemes) emits
//    nothing, and the clause is reported as uncovered. We never guess.
//  * The original text is never altered or replaced; every rule carries the clause it came from.
//  * A scheme with no extractable rule is `needs_manual_check`, never "eligible for everyone".

export type ParseStatus = "structured" | "partial" | "needs_manual_check";

export type ParsedRule = {
  field_name: string;
  operator: string;
  rule_value: string;
  description: string;
  /** The clause (or column) this rule was derived from. */
  evidence: string;
  source: "parsed" | "structured";
};

export type ParseResult = {
  status: ParseStatus;
  rules: ParsedRule[];
  clauses_total: number;
  clauses_covered: number;
  uncovered: string[];
  /** Why the whole text was set aside (e.g. alternative eligibility tracks). */
  reason: string | null;
};

type Draft = Omit<ParsedRule, "source" | "evidence" | "description">;

const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, eighteen: 18, twenty: 20, twentyone: 21, twentyfive: 25,
  thirty: 30, thirtyfive: 35, forty: 40, fortyfive: 45, fifty: 50, sixty: 60, seventy: 70,
};

function toNum(token: string): number | null {
  const t = token.toLowerCase().replace(/[-\s]/g, "");
  if (t in NUM_WORDS) return NUM_WORDS[t];
  const n = Number(t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Strip markdown, bullets, numbering and entities so clauses read as plain sentences. */
export function cleanClause(raw: string): string {
  return raw
    .replace(/\*\*|__|`/g, "")
    .replace(/^[\s>*•\-–·o]+(?=\S)/, (m) => (/^[\s>]*[o](?=\S)/.test(m) ? "" : ""))
    .replace(/^\s*(?:\d+|[a-z]|[ivx]+)[.)]\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

const HEADING = /^(?:for|in case of|category|scheme|component|eligibility|conditions?|note|notes?)\b.*:\s*$|^.{0,80}:\s*$/i;

/** Split official text into candidate clauses. Headings are returned separately. */
export function splitClauses(text: string): { clauses: string[]; headings: string[]; headingAt: number[] } {
  const clauses: string[] = [];
  const headings: string[] = [];
  const headingAt: number[] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const c = cleanClause(line.replace(/^[\s>]*[•o\-*]\s+/, "").replace(/^\s*>\s*/, ""));
    if (c.length < 4) continue;
    if (/^[\W_]*$/.test(c)) continue;
    if (HEADING.test(c) && c.length < 90) {
      headings.push(c);
      headingAt.push(clauses.length);
      continue;
    }
    // sentences within a line
    for (const s of c.split(/(?<=[.;])\s+(?=[A-Z(])/)) {
      const t = s.trim().replace(/[.;]+$/, "");
      if (t.length >= 4) clauses.push(t);
    }
  }
  return { clauses, headings, headingAt };
}

const THIRD_PARTY =
  /\b(father|mother|parents?|guardian|spouse|husband|wife|groom|bride|couple|son|daughters?|children|child|dependents?|ward|nominee|beneficiary'?s|partner|member'?s|employees?|employer)\b/i;
const ALT = /\b(or|either|alternatively|and\/or|otherwise|whichever)\b/i;
const BENIGN_OR = /\b(?:or|and)\s+(?:above|older|more|below|less|younger|equal(?:\s+to)?|upwards|over|under)\b/gi;
const NEGATION = /\b(not|never|no)\b/i;

function hasAlternation(clause: string): boolean {
  return ALT.test(clause.replace(BENIGN_OR, " ").replace(/\bor\s+(?:above|older)\b/gi, " "));
}

/** Parse "₹2,50,000", "Rs. 1.5 lakh", "3 lakhs", "₹8,00,000/-" -> rupees. */
export function parseAmounts(clause: string): number[] {
  const out: number[] = [];
  const re = /(?:₹|rs\.?|inr)\s*([\d][\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|crores?)?|([\d][\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|crores?)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clause))) {
    const base = Number((m[1] ?? m[3]).replace(/,/g, ""));
    const unit = (m[2] ?? m[4] ?? "").toLowerCase();
    if (!Number.isFinite(base)) continue;
    out.push(Math.round(unit.startsWith("lakh") || unit.startsWith("lac") ? base * 1e5 : unit.startsWith("crore") ? base * 1e7 : base));
  }
  return out;
}

const NUM = "(\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|eighteen|twenty|twenty[- ]?one|twenty[- ]?five|thirty|thirty[- ]?five|forty|forty[- ]?five|fifty|sixty|seventy)";
const AGE_BLOCK = /\b(experience|resid\w*|domicil\w*|stay|staying|lived|living|membership|member for|since|registered for|period|duration|vintage|operation|existence|incorporat\w*|business|service of|contribution|practice|working for|employed for|of marriage|after marriage|validity|tenure|lock-?in|maturity|service|left|remaining|ahead|retire\w*)\b/i;

function extractAge(c: string): Draft[] {
  if (THIRD_PARTY.test(c) || hasAlternation(c) || AGE_BLOCK.test(c)) return [];
  const strictCtx = /\bage\b|aged|years old|years of age|senior citizens?/i.test(c);
  const isRange = new RegExp(`\\bbetween\\s+(?:the\\s+age\\s+of\\s+)?${NUM}\\s*(?:years?)?\\s*(?:and|to|-)\\s*${NUM}\\s*years`, "i").test(c);
  const isBound = /\b(?:applicants?|beneficiar\w+|candidates?|persons?)\s+(?:should|must)\s+be\s+(?:at least\s+)?\d{1,3}\s*years?\s*(?:and|or)\s*(?:above|older|below|younger)/i.test(c);
  if (!strictCtx && !isRange && !isBound) return [];
  if (/\b(certificate|within|availed|graduation|death|ownership|enrol\w*|benefit|subsidy|loan|tenure|repay\w*|installments?)\b/i.test(c)) return [];
  if (/senior citizens?/i.test(c) && !/\d/.test(c) && !NEGATION.test(c)) return [{ field_name: "age", operator: "gte", rule_value: "60" }];

  let m = new RegExp(`(?:between|from)\\s+(?:the\\s+age\\s+of\\s+)?${NUM}\\s*(?:years?|yrs?)?\\s*(?:and|to|-|–)\\s*${NUM}\\s*(?:years?|yrs?)`, "i").exec(c)
    ?? new RegExp(`\\b${NUM}\\s*(?:-|–|to)\\s*${NUM}\\s*(?:years?|yrs?)`, "i").exec(c);
  if (m) {
    const lo = toNum(m[1]), hi = toNum(m[2]);
    if (lo !== null && hi !== null && lo < hi && hi <= 100 && /\bage|aged|years old|years of age|between/i.test(c)) return [{ field_name: "age", operator: "between", rule_value: `${lo}-${hi}` }];
    return [];
  }
  const out: Draft[] = [];
  const ge = new RegExp(`(?:at least|minimum(?: age)?(?: of| is| should be)?|not less than|completed|attained|more than|above|over|older than|exceed(?:ing)?)\\s*(?:the age of\\s*)?${NUM}\\s*(?:\\+\\s*)?(?:years?|yrs?)`, "i").exec(c)
    ?? new RegExp(`\\b${NUM}\\s*(?:years?|yrs?)\\s*(?:and|or)?\\s*(?:above|older|or more|and more|upwards|and over|\\+)`, "i").exec(c);
  const le = new RegExp(`(?:not (?:more|older|exceed(?:ing)?|be (?:more|older|above))(?: than)?|(?:up ?to|upto)|maximum(?: age)?(?: of| is| should be)?|(?:below|under|younger than|less than|within|at most|not exceeding)(?: the age of)?)\\s*${NUM}\\s*(?:years?|yrs?)`, "i").exec(c)
    ?? new RegExp(`\\b${NUM}\\s*(?:years?|yrs?)\\s*(?:and|or)?\\s*(?:below|younger|or less|and less|under)`, "i").exec(c);
  if (le && !/(?:above|more than|over|older than)\s*(?:the age of)?\s*\d/i.test(c.slice(Math.max(0, le.index - 12), le.index + 12))) {
    const v = toNum(le[1]);
    const strict = /\b(below|under|younger than|less than)\b/i.test(le[0]);
    if (v !== null && v <= 100) out.push({ field_name: "age", operator: strict ? "lt" : "lte", rule_value: String(v) });
  }
  if (ge && !out.length) {
    const v = toNum(ge[1]);
    const strict = /\b(more than|above|over|older than)\b/i.test(ge[0]) && !/(?:or|and)\s+(?:above|over|more|older|upwards)/i.test(c);
    if (v !== null && v <= 100 && v >= 1) out.push({ field_name: "age", operator: strict ? "gt" : "gte", rule_value: String(v) });
  }
  return out;
}

function extractGender(c: string): Draft[] {
  if (THIRD_PARTY.test(c.replace(/\bgirl child\b/gi, "girl")) || hasAlternation(c) || NEGATION.test(c)) return [];
  const words = new Set((c.toLowerCase().match(/\b(female|woman|women|girls?|male|man|men|boys?|transgender)\b/g) ?? []).map((w) => (/^(female|woman|women|girls?)$/.test(w) ? "female" : /^(male|man|men|boys?)$/.test(w) ? "male" : "transgender")));
  if (words.size !== 1) return [];
  const g = [...words][0];
  const subject = /\b(applicants?|beneficiar(?:y|ies)|candidates?|person|individual|student|citizen|farmer|worker|artisan|entrepreneur|owner|head|member|girl|woman|women|female|male)\b/i.test(c);
  const stated = /(?:should|must|has to|have to|needs? to|shall|can)\s+(?:be|only be)\s+(?:an?\s+|the\s+)?(?:\w+\s+){0,2}?(?:female|woman|women|girls?|male|man|men|boys?|transgender)\b/i.test(c)
    || /\b(?:only|exclusively)\s+(?:for\s+)?(?:\w+\s+){0,1}(?:female|women|girls?|male|men|transgender)\b/i.test(c)
    || /\b(?:female|women|woman|transgender)\s+(?:applicants?|candidates?|students?|entrepreneurs?|farmers?|workers?|beneficiar\w+)\b/i.test(c)
    || /\bapplicants?\s+(?:is|are)\s+(?:an?\s+)?(?:female|woman|male|man|girl)\b/i.test(c);
  if (!subject || !stated) return [];
  if (/\b(?:firm|unit|enterprise|company|pay|paid|wages?|salary|all)\b/i.test(c) || /\bat least one\b|\bgroups?\b|\bshgs?\b|\bsocieties\b|\bmembers?\b|\bcooperative\b|\bmajority\b|\bpercent|%/i.test(c)) return [];
  return [{ field_name: "gender", operator: "eq", rule_value: g }];
}

function extractIncome(c: string): Draft[] {
  if (!/\bincome\b/i.test(c) || /income[- ]?tax|\btax\b|\bGST\b|per capita|household income per|source of income only/i.test(c) || hasAlternation(c.replace(/\bfrom all sources?\b/gi, " ")) ) return [];
  if (/\b(rural|urban)\b/i.test(c) || /\bminimum income\b|at least .*income|income .*at least/i.test(c)) return [];
  const amounts = [...new Set(parseAmounts(c))];
  if (amounts.length !== 1) return [];
  const upper = /(?:not\s+(?:exceed|be more than|be above|cross|more than|above)|less than|below|upto|up to|under|within|maximum|not exceeding|should not be more|does not exceed|doesn't exceed|limit(?:ed)? to|ceiling|lower than|at most)/i.test(c);
  if (!upper) return [];
  const strict = /\b(less than|below|under|lower than)\b/i.test(c) && !/not\s+(?:exceed|be more)/i.test(c);
  let v = amounts[0];
  const monthly = /\b(monthly|per month|a month|pm\b|per mensem|p\.m\.)/i.test(c);
  if (monthly && /\b(annual|yearly|per year|per annum|p\.a\.)/i.test(c)) return [];
  if (monthly) v *= 12;
  return [{ field_name: "annual_income", operator: strict ? "lt" : "lte", rule_value: String(v) }];
}

const CASTE_TOKENS: Array<[RegExp, string]> = [
  [/\bscheduled castes?\b|\bSCs?\b/, "sc"],
  [/\bscheduled tribes?\b|\bSTs?\b|\btribal\b|\bPVTGs?\b/, "st"],
  [/\bother backward class(?:es)?\b|\bOBCs?\b|\bbackward class(?:es)?\b/i, "obc"],
  [/\beconomically weaker sections?\b|\bEWS\b/i, "ews"],
];

function extractCaste(c: string): Draft[] {
  if (THIRD_PARTY.test(c) || NEGATION.test(c)) return [];
  if (/relaxation|reserv|preference|priority|quota|percent|%|\bseats?\b|additional|higher|extra|category[- ]wise|categories|minorit|\bEBC\b|\bDNT\b|\bgeneral\b|\bGEN\b|\bmaximum\b|\bup ?to\b|\bamount\b|₹|\bRs/i.test(c)) return [];
  const found: string[] = [];
  for (const [re, tok] of CASTE_TOKENS) if (re.test(c)) found.push(tok);
  if (!found.length) return [];
  if (!/\b(belong(?:s|ing)?|from|member|category|caste|community|tribe|class|should be|must be|hail)\b/i.test(c)) return [];
  // The only alternation allowed is a plain list of the caste tokens themselves.
  const stripped = c.replace(/\b(?:SC|ST|OBC|EWS|PVTG)s?\b|scheduled castes?|scheduled tribes?|other backward class(?:es)?|backward class(?:es)?|economically weaker sections?/gi, " ");
  if (/\b(?:firm|enterprise|unit|company|entrepreneurs?|institutions?|areas?)\b/i.test(c)) return [];
  let collapsed = c.replace(/\b(?:SC|ST|OBC|EWS|PVTG)s?\b|scheduled castes?|scheduled tribes?|other backward class(?:es)?|backward class(?:es)?|economically weaker sections?/gi, "X");
  for (let i = 0; i < 5; i++) collapsed = collapsed.replace(/X(?:\s*\([^)]*\))?\s*(?:,|\/|&|\bor\b|\band\b)\s*X/g, "X");
  if (/\b(?:or|either|alternatively|otherwise)\b/i.test(collapsed)) return [];
  void stripped;
  const joined = found.length > 1 ? found.join(",") : found[0];
  return [{ field_name: "caste_category", operator: found.length > 1 ? "in" : "eq", rule_value: joined }];
}

const OCC: Array<[RegExp, string]> = [
  [/\b(small|marginal|landholding|land[- ]holding|registered)?\s*farmers?\b|\bcultivators?\b/i, "farmer"],
  [/\bagricultur(?:e|al)\s+(?:labou?rers?|workers?)\b|\bfarm labou?rers?\b/i, "agri_labor"],
  [/\bartisans?\b|\bweavers?\b|\bcraftspersons?\b|\bcraftsmen\b|\bhandloom\b/i, "artisan"],
  [/\b(?:building|construction)\s+(?:and other construction\s+)?workers?\b|\bBOCW\b/i, "construction"],
];

function extractOccupation(c: string): Draft[] {
  if (THIRD_PARTY.test(c) || hasAlternation(c) || NEGATION.test(c)) return [];
  if (/\bcooperatives?\b|\bsocieties\b|\bgroups?\b|\bFPOs?\b|\bcompan(?:y|ies)\b|\bboards?\b|\bregistered with\b|\bmember\b|\binstitutions?\b|\bland\b|\bfarmer'?s?\s+(?:producer|family)/i.test(c)) return [];
  if (!/\b(applicants?|beneficiar(?:y|ies)|person|individual|candidate|should be|must be|is a|engaged)\b/i.test(c)) return [];
  const found = OCC.filter(([re]) => re.test(c)).map(([, v]) => v);
  if (found.length !== 1) return [];
  if (!/(?:should|must|has to|shall)\s+be\s+(?:an?\s+|the\s+)?(?:\w+\s+){0,3}?(?:farmer|cultivator|labou?rer|worker|artisan|weaver|craftsperson|craftsman)|engaged in|\bis an?\s+(?:\w+\s+){0,2}?(?:farmer|artisan|weaver)/i.test(c)) return [];
  return [{ field_name: "occupation", operator: "eq", rule_value: found[0] }];
}

function extractFlags(c: string): Draft[] {
  const out: Draft[] = [];
  const third = THIRD_PARTY.test(c) || /\b(?:heir|priority|priorit\w+|preferabl\w+|preferen\w+|groups?|deceased|died|death|engaged|empowerment|additional|except|school|\d\s*%)\b/i.test(c) || /%/.test(c);
  const alt = hasAlternation(c);
  const neg = NEGATION.test(c);
  if (!third && !alt && !neg) {
    if (/\b(?:person with|persons with|people with)\s+(?:a\s+)?(?:disabilit\w+|benchmark disabilit\w+)|\bdisabilit(?:y|ies)\s+of\s+(?:at least\s+|minimum\s+)?\d+\s*%|\b(?:differently[- ]abled|divyang\w*|physically (?:handicapped|challenged)|PwD)\b|\bshould be (?:a )?(?:\w+\s+)?disabled\b|\bdisabled (?:person|applicant|student)\b/i.test(c))
      out.push({ field_name: "is_differently_abled", operator: "eq", rule_value: "true" });
    if (/\b(?:should|must|has to|needs to)\s+be\s+(?:currently\s+)?(?:an?\s+)?(?:\w+\s+){0,2}?student\b|\b(?:should|must)\s+be\s+(?:currently\s+)?(?:studying|enrolled|pursuing)\b|\bstudying in (?:class|standard|grade)\b/i.test(c)
      && !/\bparent|\bstudent[s]?\s+(?:of|in)\s+(?:the\s+)?family\b/i.test(c)) out.push({ field_name: "is_student", operator: "eq", rule_value: "true" });
    if (/\b(?:belong to|belonging to|living|live|from|should be (?:from|a)|member of)\s+(?:a\s+|the\s+)?(?:BPL|below poverty line)|\bBPL\s+(?:family|household|category|card)|\bbelow (?:the )?poverty line\b/i.test(c))
      out.push({ field_name: "is_bpl", operator: "eq", rule_value: "true" });
    if (/\bwidows?\b/i.test(c) && /(?:should|must)\s+be\s+(?:a\s+)?(?:\w+\s+){0,2}?widow\b|\bwidow(?:ed)?\s+(?:women|woman|applicants?)\b/i.test(c))
      out.push({ field_name: "marital_status", operator: "eq", rule_value: "widowed" });
    else if (/(?:should|must)\s+be\s+(?:an?\s+)?unmarried\b/i.test(c)) out.push({ field_name: "marital_status", operator: "eq", rule_value: "unmarried" });
    const rural = /\brural\b/i.test(c), urban = /\burban\b/i.test(c);
    if (rural !== urban && /(?:should|must)\s+(?:be\s+)?(?:a\s+)?(?:resid\w+|living|live|reside|belong)|\bresident of (?:a\s+)?(?:rural|urban)|\b(?:rural|urban) (?:area|resident|household|areas)\b/i.test(c)
      && !/\bland\b|\bhousing\b|\bproperty\b/i.test(c))
      out.push({ field_name: "residence_area", operator: "eq", rule_value: rural ? "rural" : "urban" });
  }
  return out;
}

type Extractor = (c: string) => Draft[];
const EXTRACTORS: Extractor[] = [extractAge, extractGender, extractIncome, extractCaste, extractOccupation, extractFlags];

/** True when a clause only restates something every applicant satisfies / nothing profile-checkable. */
function isBoilerplate(c: string): boolean {
  return /^(?:the\s+)?(?:applicant|beneficiary|person|candidate)\s+(?:should|must|has to)\s+be\s+(?:an?\s+)?(?:Indian\s+citizen|citizen of India|Indian national)$/i.test(c)
    || /^(?:applicant|beneficiary|candidate)s?\s+(?:should|must)\s+(?:be\s+)?(?:an?\s+)?(?:Indian|citizen of India)$/i.test(c);
}

function describe(d: Draft): string {
  const f = d.field_name, v = d.rule_value;
  switch (f) {
    case "age": return d.operator === "between" ? `Age ${v.replace("-", " to ")} years` : `Age ${{ gte: "at least", lte: "at most", gt: "over", lt: "under" }[d.operator]} ${v} years`;
    case "annual_income": return `Annual income ${d.operator === "lt" ? "below" : "up to"} ₹${Number(v).toLocaleString("en-IN")}`;
    case "gender": return `Applicant must be ${v}`;
    case "caste_category": return `Category: ${v.split(",").map((x) => x.toUpperCase()).join(" / ")}`;
    case "occupation": return `Occupation: ${v.replace("_", " ")}`;
    case "is_differently_abled": return "Applicant must be a person with disability";
    case "is_student": return "Applicant must be a student";
    case "is_bpl": return "Must belong to a BPL household";
    case "marital_status": return `Marital status: ${v}`;
    case "residence_area": return `Residence area: ${v}`;
    case "state": return `Resident of ${v}`;
    default: return `${f} ${d.operator} ${v}`;
  }
}

/**
 * @param text   official eligibility text (may be null/empty)
 * @param opts.state  the scheme's structured state column; non-ALL_INDIA adds a residency rule
 */
export function parseEligibility(text: string | null | undefined, opts: { state?: string | null } = {}): ParseResult {
  const stateRule: ParsedRule[] =
    opts.state && opts.state !== "ALL_INDIA"
      ? [{ field_name: "state", operator: "eq", rule_value: opts.state, description: describe({ field_name: "state", operator: "eq", rule_value: opts.state }), evidence: `schemes.state = ${opts.state}`, source: "structured" }]
      : [];
  const empty = (reason: string, clauses = 0): ParseResult => ({
    status: "needs_manual_check",
    rules: stateRule,
    clauses_total: clauses,
    clauses_covered: 0,
    uncovered: [],
    reason,
  });

  const raw = (text ?? "").trim();
  if (!raw) return empty("no_eligibility_text");

  const lines = raw.split("\n").map((l) => l.trim());
  if (lines.some((l) => /^[\W_]*(?:or|and\/or)[\W_]*$/i.test(l))) return empty("alternative_tracks");
  const { clauses, headings, headingAt } = splitClauses(raw);
  if (!clauses.length) return empty("no_clauses", 0);
  const altHeading = headings.findIndex((h) => /\b(?:any|at least)\s+one\s+of\s+the\s+following|\bany\s+of\s+the\s+following|\bone\s+of\s+the\s+following|\bfollowing\s+categories/i.test(h));
  const headingsForSections = altHeading >= 0 ? headings.length - 1 : headings.length;
  if (headingsForSections >= 2) return empty("multiple_sections", clauses.length);

  const drafts: Array<{ d: Draft; clause: string }> = [];
  const covered = new Set<string>();
  // "...any one of the following" introduces alternative categories: clauses from there on are not conjunctive.
  const ALT_MARKER = /\b(?:any|at least)\s+one\s+of\s+the\s+following|\bany\s+of\s+the\s+following|\beither\s+of\s+the\s+following|\bfollowing\s+categories|\bone\s+of\s+the\s+following/i;
  const altClause = clauses.findIndex((cl) => ALT_MARKER.test(cl));
  const altAt = altHeading >= 0 ? (altClause >= 0 ? Math.min(altClause, headingAt[altHeading]) : headingAt[altHeading]) : altClause;
  for (const [i, clause] of clauses.entries()) {
    if ((altAt >= 0 && i >= altAt) || /\b(?:not|never)\s+(?:be\s+)?(?:eligible|entitled|allowed)\b|\bineligible\b|\bexcluded\b/i.test(clause)) continue;
    let hit = false;
    for (const ex of EXTRACTORS) for (const d of ex(clause)) { drafts.push({ d, clause }); hit = true; }
    if (hit || isBoilerplate(clause)) covered.add(clause);
  }

  // Conflicting values for the same field/operator mean the text describes several people or tracks.
  const byKey = new Map<string, Set<string>>();
  for (const { d } of drafts) {
    const k = `${d.field_name}:${d.operator === "between" ? "age" : d.operator}`;
    (byKey.get(k) ?? byKey.set(k, new Set()).get(k)!).add(d.rule_value);
  }
  const conflicted = new Set<string>();
  const ageFields = drafts.filter(({ d }) => d.field_name === "age");
  const betweens = ageFields.filter(({ d }) => d.operator === "between");
  const lower = ageFields.filter(({ d }) => d.operator === "gte" || d.operator === "gt").length;
  const upper = ageFields.filter(({ d }) => d.operator === "lte" || d.operator === "lt").length;
  if (betweens.length > 1 || (betweens.length === 1 && ageFields.length > 1) || lower > 1 || upper > 1) conflicted.add("age");
  for (const [k, vals] of byKey) if (vals.size > 1) conflicted.add(k.split(":")[0]);

  const seen = new Set<string>();
  const rules: ParsedRule[] = [...stateRule];
  for (const { d, clause } of drafts) {
    if (conflicted.has(d.field_name)) { covered.delete(clause); continue; }
    const key = `${d.field_name}:${d.operator}:${d.rule_value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rules.push({ ...d, description: describe(d), evidence: clause.slice(0, 400), source: "parsed" });
  }
  // Recompute coverage: a clause stays covered only if one of its rules survived.
  const survivedClauses = new Set(rules.filter((r) => r.source === "parsed").map((r) => r.evidence));
  for (const c of [...covered]) if (!isBoilerplate(c) && !survivedClauses.has(c.slice(0, 400))) covered.delete(c);

  const uncovered = clauses.filter((c) => !covered.has(c));
  const parsedCount = rules.filter((r) => r.source === "parsed").length;
  const status: ParseStatus = parsedCount === 0 ? "needs_manual_check" : uncovered.length === 0 ? "structured" : "partial";
  return { status, rules, clauses_total: clauses.length, clauses_covered: clauses.length - uncovered.length, uncovered: uncovered.slice(0, 50), reason: conflicted.size ? `conflicting:${[...conflicted].join(",")}` : null };
}
