import { describe, it, expect } from "vitest";
import { slugify, csvField, toCsv, parseCsv, validateResource, ministryKey } from "../../../scripts/lib/okf.mjs";

const res = {
  name: "t",
  schema: { primaryKey: "id", fields: [
    { name: "id", type: "integer", constraints: { required: true, unique: true } },
    { name: "kind", type: "string", constraints: { enum: ["a", "b"] } },
    { name: "n", type: "number" },
    { name: "d", type: "date" },
  ] },
};
const csv = (rows: string[][]) => rows.map((r) => r.join(",")).join("\n") + "\n";

describe("okf helpers", () => {
  it("slugifies and merges ministry spellings", () => {
    expect(slugify("Ministry Of Agriculture & Farmers Welfare")).toBe("ministry-of-agriculture-farmers-welfare");
    expect(ministryKey("Ministry Of Health & Family Welfare")).toBe(ministryKey("Ministry of Health and Family Welfare"));
  });
  it("round-trips CSV with quotes, commas and newlines", () => {
    const fields = [{ name: "a" }, { name: "b" }];
    const rows = [{ a: 'he said "hi", ok', b: "line1\nline2" }];
    expect(parseCsv(toCsv(fields, rows))).toEqual([["a", "b"], ['he said "hi", ok', "line1\nline2"]]);
    expect(csvField(null)).toBe("");
  });
  it("accepts a valid table", () => {
    expect(validateResource(res, csv([["id", "kind", "n", "d"], ["1", "a", "2.5", "2026-01-02"]]))).toEqual([]);
  });
  it("reports header mismatch, duplicates, missing required, bad types and enum violations", () => {
    expect(validateResource(res, csv([["id", "x"], ["1", "a"]]))[0]).toMatch(/header/);
    const p = validateResource(res, csv([["id", "kind", "n", "d"], ["1", "a", "x", "2026-13-40"], ["1", "z", "", ""], ["", "a", "", ""]]));
    expect(p.join("\n")).toMatch(/duplicate id/);
    expect(p.join("\n")).toMatch(/not number/);
    expect(p.join("\n")).toMatch(/not date/);
    expect(p.join("\n")).toMatch(/not in enum/);
    expect(p.join("\n")).toMatch(/id is required/);
  });
});
