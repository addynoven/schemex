import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
import { buildExplanation, normalizeProfile, type Rule } from "@/lib/eligibility-engine";
import { parseEligibility } from "@/lib/eligibility-parser";

const mk = (text: string, state = "ALL_INDIA", parse?: string) => {
  const r = parseEligibility(text, { state });
  return {
    id: 1, name: "S", slug: "s", state, ministry: "M", description: "", application_url: null,
    field_name: null, operator: null, rule_value: null, benefit_title: null,
    eligibility_parse_status: parse ?? r.status,
    rules: r.rules.map((x) => ({ field_name: x.field_name, operator: x.operator, rule_value: x.rule_value, source: x.source })) as Rule[],
    benefits: [],
  };
};
const TEXT = "- The applicant should be a female.\n- The applicant should be between 18 and 45 years of age.\n- The annual family income should not exceed ₹2,50,000.";

describe("engine on parsed rules", () => {
  it("eligible when every rule passes and text is fully structured", () => {
    const e = buildExplanation(mk(TEXT), normalizeProfile({ gender: "Female", age: 30, annual_income: 100000 }));
    expect(e.status).toBe("eligible");
  });
  it("hard failure (gender) is ineligible", () => {
    const e = buildExplanation(mk(TEXT), normalizeProfile({ gender: "Male", age: 30, annual_income: 100000 }));
    expect(e.status).toBe("ineligible");
    expect(e.failed_criteria[0].field).toBe("gender");
  });
  it("income-only failure is nearly eligible, not eligible", () => {
    const e = buildExplanation(mk(TEXT), normalizeProfile({ gender: "Female", age: 30, annual_income: 900000 }));
    expect(e.status).toBe("nearly_eligible");
  });
  it("missing profile info is not treated as eligible", () => {
    const e = buildExplanation(mk(TEXT), normalizeProfile({ gender: "Female" }));
    expect(e.status).toBe("nearly_eligible");
    expect(e.missing_count).toBe(2);
  });
  it("partially parsed text never says eligible", () => {
    const e = buildExplanation(mk(TEXT + "\n- Must hold a valid ration card."), normalizeProfile({ gender: "Female", age: 30, annual_income: 1 }));
    expect(e.status).toBe("likely_eligible");
    expect(e.needs_manual_check).toBe(true);
  });
  it("scheme with no rules is needs_manual_check", () => {
    const e = buildExplanation(mk("- Must hold a valid ration card."), normalizeProfile({ age: 30 }));
    expect(e.status).toBe("needs_manual_check");
  });
  it("state-only rule: wrong state is ineligible, right state still needs manual check", () => {
    const s = mk("- Must hold a valid ration card.", "Bihar");
    expect(buildExplanation(s, normalizeProfile({ state: "Kerala" })).status).toBe("ineligible");
    expect(buildExplanation(s, normalizeProfile({ state: "Bihar" })).status).toBe("needs_manual_check");
  });
  it("normalizes profile labels from the check form", () => {
    const p = normalizeProfile({ gender: "Other", marital_status: "Widowed / Single Mother", occupation: "student", date_of_birth: "2000-01-01" });
    expect(p).toMatchObject({ gender: "transgender", marital_status: "widowed", is_student: true });
    expect(typeof p.age).toBe("number");
  });
  it("caste and disability rules evaluate against the form values", () => {
    const s = mk("- The applicant should belong to SC or ST category.\n- The applicant should be a person with disability.");
    expect(buildExplanation(s, normalizeProfile({ caste_category: "ST", is_differently_abled: true })).status).toBe("eligible");
    expect(buildExplanation(s, normalizeProfile({ caste_category: "General", is_differently_abled: true })).status).toBe("ineligible");
  });
});
