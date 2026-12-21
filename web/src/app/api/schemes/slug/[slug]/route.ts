import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { cacheGet, cacheSet } from "@/lib/redis";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const rawSlug = (await context.params).slug;
    const slug = decodeURIComponent(rawSlug).toLowerCase().trim();

    // 1. Try Redis cache first (eliminates 4 PostgreSQL table joins)
    const cacheKey = `scheme:detail:v2:${slug}`;
    const cached = await cacheGet<any>(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // 2. Fetch main scheme record from PostgreSQL
    const result = await query(
      "SELECT * FROM schemes WHERE status = 'active' AND (slug = $1 OR LOWER(slug) = $2 OR LOWER(name) = $2) LIMIT 1",
      [rawSlug, slug]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
    }

    const scheme = result.rows[0];

    // 2. Query relational database tables using foreign key scheme_id
    const benefitsRes = await query(
      "SELECT id, scheme_id, title, description FROM benefits WHERE scheme_id = $1 ORDER BY id ASC",
      [scheme.id]
    ).catch(() => ({ rows: [] }));

    const rulesRes = await query(
      "SELECT id, scheme_id, field_name, operator, rule_value, description, source, evidence FROM eligibility_rules WHERE scheme_id = $1 ORDER BY id ASC",
      [scheme.id]
    ).catch(() => ({ rows: [] }));

    const docsRes = await query(
      "SELECT id, scheme_id, document_name, is_mandatory, description FROM required_documents WHERE scheme_id = $1 ORDER BY is_mandatory DESC, id ASC",
      [scheme.id]
    ).catch(() => ({ rows: [] }));

    const benefits = benefitsRes.rows || [];
    const eligibility_rules = rulesRes.rows || [];
    const required_documents = docsRes.rows || [];

    // No fabricated fallbacks: benefits, rules and documents are returned exactly as stored.
    // Required documents are not published by the official source, so the list is empty for most schemes.

    const payload = {
      ...scheme,
      benefits,
      eligibility_rules,
      required_documents,
    };

    // Cache the enriched scheme details in Redis for 24 hours (86400s)
    await cacheSet(cacheKey, payload, 86400);

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to load scheme details:", error);
    return NextResponse.json(
      { error: "Failed to load scheme details" },
      { status: 500 },
    );
  }
}
