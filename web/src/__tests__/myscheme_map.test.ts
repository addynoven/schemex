import { describe, it, expect } from "vitest";
import { mapScheme, mapCategory, mapState, decodeEntities } from "../../scripts/lib/myscheme-map.mjs";
import { scoreAll } from "../../scripts/lib/scheme-quality.mjs";

const hit = { slug: "pm-kisan", beneficiaryState: ["All"], level: "Central", schemeCloseDate: "" };
const detail = {
  _id: "62a70e86",
  slug: "pm-kisan",
  en: {
    basicDetails: {
      schemeName: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
      level: { value: "central" },
      schemeCategory: [{ label: "Agriculture,Rural & Environment" }],
      nodalMinistryName: { label: "Ministry Of Agriculture and Farmers Welfare" },
      schemeOpenDate: "2019-02-24",
      tags: ["Farmer", "Income"],
    },
    schemeContent: {
      briefDescription: "With a view to provide income support to all landholding farmers&amp;#39; families, the scheme gives Rs 6,000 per year.",
      benefits_md: "- **Financial Assistance:** ₹6,000 per year in 3 equal instalments",
      benefitTypes: { label: "Cash" },
    },
    applicationProcess: [{ mode: "Online", url: "https://pmkisan.gov.in/RegistrationFormnew.aspx", process_md: "**Step 1:** Visit the portal." }],
    eligibilityCriteria: { eligibilityDescription_md: "- All landholding farmers' families with cultivable land holding." },
  },
};

describe("myscheme mapping", () => {
  it("maps a detail payload without inventing structured data", () => {
    const m = mapScheme(hit, detail, "2026-12-18");
    expect(m.slug).toBe("pm-kisan");
    expect(m.state).toBe("ALL_INDIA");
    expect(m.category).toBe("Agriculture");
    expect(m.source_url).toBe("https://www.myscheme.gov.in/schemes/pm-kisan");
    expect(m.application_url).toBe("https://pmkisan.gov.in/RegistrationFormnew.aspx");
    expect(m.benefit?.description).toContain("₹6,000");
    expect(m.eligibility_text).toContain("landholding");
    expect(m.unverified_fields).toBe("");
    expect(m.closed).toBe(false);
  });

  it("decodes double-encoded entities", () => {
    expect(decodeEntities("farmers&amp;#39; &amp;quot;x&amp;quot;")).toBe("farmers' \"x\"");
  });

  it("maps state level schemes to their state and falls back safely", () => {
    expect(mapState("State", ["Jammu & Kashmir"])).toBe("Jammu and Kashmir");
    expect(mapState("state", ["All"])).toBe("ALL_INDIA");
    expect(mapCategory(["Health & Wellness"])).toBe("Healthcare");
    expect(mapCategory(["Something unknown"])).toBe("General");
  });

  it("marks closed schemes", () => {
    expect(mapScheme({ ...hit, schemeCloseDate: "2025-03-31" }, detail, "2026-12-18").closed).toBe(true);
  });

  it("an ingested scheme passes the quality bar with official text instead of rules", () => {
    const m = mapScheme(hit, detail, "2026-12-18");
    const [r] = scoreAll([{ ...m, benefits: 1, rules: 0, docs: 0 }]);
    expect(r.publish).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(70);
  });
});
