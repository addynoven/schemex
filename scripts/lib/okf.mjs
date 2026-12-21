// Pure helpers for the OKF (Open Knowledge Framework / Frictionless Data Package) builder. No I/O.

export const slugify = (s) =>
  String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "unknown";

/** RFC 4180 field quoting. */
export function csvField(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const toCsv = (fields, rows) =>
  [fields.map((f) => f.name).join(","), ...rows.map((r) => fields.map((f) => csvField(r[f.name])).join(","))].join("\n") + "\n";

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
  return rows;
}

const TYPE_CHECK = {
  string: () => true,
  integer: (v) => /^-?\d+$/.test(v),
  number: (v) => v !== "" && Number.isFinite(Number(v)),
  date: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)),
};

/** Validate one tabular resource's CSV text against its Frictionless table schema. Returns a list of problems. */
export function validateResource(resource, csvText) {
  const problems = [];
  const rows = parseCsv(csvText);
  const fields = resource.schema.fields;
  const head = rows[0] ?? [];
  if (head.join(",") !== fields.map((f) => f.name).join(",")) {
    return [`${resource.name}: header [${head.join(",")}] does not match schema [${fields.map((f) => f.name).join(",")}]`];
  }
  const seen = fields.map(() => new Set());
  const pk = [].concat(resource.schema.primaryKey ?? []);
  const pkSeen = new Set();
  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    if (r.length !== fields.length) { problems.push(`${resource.name}:${line}: ${r.length} cells, expected ${fields.length}`); return; }
    fields.forEach((f, k) => {
      const v = r[k];
      if (v === "") { if (f.constraints?.required) problems.push(`${resource.name}:${line}: ${f.name} is required`); return; }
      if (!TYPE_CHECK[f.type](v)) problems.push(`${resource.name}:${line}: ${f.name}=${JSON.stringify(v.slice(0, 40))} is not ${f.type}`);
      if (f.constraints?.unique) { if (seen[k].has(v)) problems.push(`${resource.name}:${line}: duplicate ${f.name}=${v}`); seen[k].add(v); }
      if (f.constraints?.enum && !f.constraints.enum.includes(v)) problems.push(`${resource.name}:${line}: ${f.name}=${v} not in enum`);
    });
    if (pk.length) {
      const key = pk.map((n) => r[fields.findIndex((f) => f.name === n)]).join("\u0000");
      if (pkSeen.has(key)) problems.push(`${resource.name}:${line}: duplicate primary key`); pkSeen.add(key);
    }
  });
  return problems;
}

/** Normalised key used to merge spelling variants of one ministry ("Ministry Of X" vs "Ministry of X"). */
export const ministryKey = (name) => String(name).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
