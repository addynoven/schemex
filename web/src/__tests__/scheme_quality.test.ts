import { describe, it, expect } from "vitest";
// @ts-expect-error plain ESM module shared with the CLI
import { scoreScheme, scoreAll, summarize, isGovUrl } from "../../scripts/lib/scheme-quality.mjs";

const good = {
  name: "Pradhan Mantri Kisan Samman Nidhi",
  description: "Direct income support of ₹6,000 per year paid in three equal installments to farmer families.",
  ministry: "Ministry of Agriculture and Farmers Welfare",
  state: "ALL_INDIA",
  category: "Agriculture",
  application_url: "https://pmkisan.gov.in",
  benefits: 1,
  rules: 2,
  docs: 3,
};

describe("scheme quality scoring", () => {
  it("publishes a complete curated scheme", () => {
    const r = scoreScheme(good);
    expect(r.publish).toBe(true);
    expect(r.score).toBe(100);
  });

  it("hard-fails Phase-N clone names", () => {
    const r = scoreScheme({ ...good, name: "Bihar Phase-12 Solar Krishi Pump Subsidy" });
    expect(r.publish).toBe(false);
    expect(r.hard).toContain("phase_clone_name");
  });

  it("hard-fails the fabricated generator descriptions and URLs", () => {
    const a = scoreScheme({ ...good, description: "Central flagship program: Free kits. Administered by X, Government of India." });
    expect(a.hard).toContain("synthetic_description");
    const b = scoreScheme({ ...good, application_url: "https://serviceonline.gov.in/bihar" });
    expect(b.hard).toContain("synthetic_url");
    const c = scoreScheme({ ...good, application_url: "https://dbtbharat.gov.in/schemes/some-slug" });
    expect(c.hard).toContain("synthetic_url");
  });

  it("hard-fails scraper boilerplate and placeholder names", () => {
    expect(scoreScheme({ ...good, name: "You need to sign in before applying for schemes" }).hard).toContain("scraper_boilerplate_name");
    expect(scoreScheme({ ...good, name: "Lorem ipsum scheme" }).hard).toContain("placeholder_name");
    expect(scoreScheme({ ...good, name: "Kisan Ã¢â‚¬â„¢ Yojana" }).hard).toContain("garbled_name");
  });

  it("scores missing data down below the publish bar without hard flags", () => {
    const r = scoreScheme({ name: "Some Real Yojana", description: "short" });
    expect(r.hard).toEqual([]);
    expect(r.publish).toBe(false);
    expect(r.soft).toEqual(expect.arrayContaining(["short_description", "missing_url", "no_benefits"]));
  });

  it("accepts gov hosts and rejects others", () => {
    expect(isGovUrl("https://pmkisan.gov.in")).toBe(true);
    expect(isGovUrl("https://nsap.nic.in/x")).toBe(true);
    expect(isGovUrl("https://example.com")).toBe(false);
    expect(isGovUrl("not a url")).toBe(false);
  });

  it("dedupes by normalized name keeping the best score", () => {
    const results = scoreAll([
      { ...good, id: 1, benefits: 0 },
      { ...good, id: 2, name: "pradhan mantri kisan samman nidhi!" },
    ]);
    expect(results[0].publish).toBe(false);
    expect(results[1].publish).toBe(true);
    expect(summarize(results)).toMatchObject({ total: 2, published: 1, quarantined: 1 });
  });
});
