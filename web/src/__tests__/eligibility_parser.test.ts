import { describe, it, expect } from "vitest";
import { parseEligibility, parseAmounts } from "@/lib/eligibility-parser";

const rule = (r: ReturnType<typeof parseEligibility>, f: string) => r.rules.find((x) => x.field_name === f);

describe("parseEligibility", () => {
  it("extracts age range, gender and income and keeps evidence", () => {
    const r = parseEligibility(
      "1. The applicant should be a female.\n2. The applicant should be between 18 and 45 years of age.\n3. The annual family income should not exceed ₹2,50,000/-.",
    );
    expect(rule(r, "gender")).toMatchObject({ operator: "eq", rule_value: "female" });
    expect(rule(r, "age")).toMatchObject({ operator: "between", rule_value: "18-45" });
    expect(rule(r, "annual_income")).toMatchObject({ operator: "lte", rule_value: "250000" });
    expect(rule(r, "age")!.evidence).toContain("18 and 45");
    expect(r.status).toBe("structured");
  });

  it("handles lakh amounts and minimum age", () => {
    const r = parseEligibility("- Annual income must be less than 1.5 lakh.\n- Applicant must be at least 60 years old.");
    expect(rule(r, "annual_income")).toMatchObject({ operator: "lt", rule_value: "150000" });
    expect(rule(r, "age")).toMatchObject({ operator: "gte", rule_value: "60" });
  });

  it("extracts caste lists", () => {
    const r = parseEligibility("- The applicant should belong to SC, ST or OBC category.");
    expect(rule(r, "caste_category")).toMatchObject({ operator: "in", rule_value: "sc,st,obc" });
  });

  it("extracts disability, student and BPL flags", () => {
    const r = parseEligibility("- The applicant should be a person with disability.\n- The applicant must be a student.\n- Must belong to a BPL family.");
    expect(rule(r, "is_differently_abled")).toBeTruthy();
    expect(rule(r, "is_student")).toBeTruthy();
    expect(rule(r, "is_bpl")).toBeTruthy();
  });

  it("does not guess on alternatives or third parties", () => {
    const r = parseEligibility("- The applicant should be female or a senior citizen.\n- The groom should be between 21 and 45 years of age.\n- The bride should be between 18 and 45 years of age.");
    expect(r.rules).toHaveLength(0);
    expect(r.status).toBe("needs_manual_check");
  });

  it("sets aside multi-track text separated by OR", () => {
    const r = parseEligibility("- Applicant should be female.\nOR\n- Applicant should be at least 60 years old.");
    expect(r.status).toBe("needs_manual_check");
    expect(r.reason).toBe("alternative_tracks");
  });

  it("drops conflicting age ranges", () => {
    const r = parseEligibility("- Applicants in category A should be between 18 and 30 years.\n- Applicants in category B should be between 31 and 45 years.");
    expect(rule(r, "age")).toBeUndefined();
  });

  it("ignores residence-duration and experience years as age", () => {
    const r = parseEligibility("- The applicant should be resident of the state for at least 5 years.\n- Minimum 3 years of experience.");
    expect(r.rules).toHaveLength(0);
  });

  it("adds a state rule from the structured column and marks partial", () => {
    const r = parseEligibility("- Must hold a valid ration card.", { state: "Bihar" });
    expect(r.rules).toEqual([expect.objectContaining({ field_name: "state", rule_value: "Bihar", source: "structured" })]);
    expect(r.status).toBe("needs_manual_check"); // state alone is not a text-derived rule
    expect(r.uncovered).toHaveLength(1);
  });

  it("empty text is needs_manual_check, never eligible-for-all", () => {
    expect(parseEligibility("", {}).status).toBe("needs_manual_check");
    expect(parseEligibility(null).rules).toEqual([]);
  });

  it("does not treat priority, heirs or firms as applicant criteria", () => {
    const r = parseEligibility("- Females and beneficiaries below poverty line will be given priority.\n- The applicant should be the legal heir of the differently abled person.\n- The firm must be run by SC/ST entrepreneur.\n- The applicant should be 60 years and above.");
    expect(rule(r, "is_bpl")).toBeUndefined();
    expect(rule(r, "is_differently_abled")).toBeUndefined();
    expect(rule(r, "caste_category")).toBeUndefined();
    expect(rule(r, "age")).toMatchObject({ operator: "gte", rule_value: "60" });
  });

  it("ignores exclusions, service years and alternative category lists", () => {
    const r = parseEligibility("- (Faculty above 50 years of age is not eligible to apply)\n- The applicant should have a minimum of 10 years of service left.\n- The applicant should be at least 19 years old.\n- Must belong to any one of the following categories:\n- Women belonging to scheduled castes and scheduled tribes\n- Women whose net family income is less than Rs. 8 Lakh per annum");
    expect(r.rules.map((x) => `${x.field_name}:${x.operator}:${x.rule_value}`)).toEqual(["age:gte:19"]);
  });

  it("drops age when two lower bounds conflict", () => {
    const r = parseEligibility("- Applicant age should be at least 18 years.\n- Applicant age should be at least 25 years for the second component.");
    expect(rule(r, "age")).toBeUndefined();
  });

  it("is deterministic", () => {
    const t = "- The applicant should be a woman.\n- Age 18-40 years.";
    expect(parseEligibility(t)).toEqual(parseEligibility(t));
  });
});

describe("parseAmounts", () => {
  it("parses rupee forms", () => {
    expect(parseAmounts("₹8,00,000/-")).toEqual([800000]);
    expect(parseAmounts("Rs. 2 lakhs and 3 lakh")).toEqual([200000, 300000]);
  });
});
