import { describe, it, expect, vi, beforeEach } from "vitest";

const calls: string[] = [];
const queryMock = vi.fn(async (sql: string) => {
  calls.push(sql);
  return { rows: [{ total_schemes: "1", last_updated_at: "x", version: "1", id: 7 }], rowCount: 1 };
});
vi.mock("@/lib/db", () => ({ query: (...a: [string]) => queryMock(...a) }));
vi.mock("@/lib/legacy-auth", () => ({ getAuthenticatedUser: async () => ({ id: 1, role: "admin", email: "a@b.co" }) }));

import { NextRequest } from "next/server";
import { GET as sync } from "@/app/api/schemes/sync/route";
import { GET as version } from "@/app/api/schemes/version/route";
import { DELETE as adminDelete } from "@/app/api/admin/schemes/[id]/route";

const WRITE = /\b(insert|update|delete|truncate|drop|alter|create)\b/i;

describe("catalog write safety", () => {
  beforeEach(() => { calls.length = 0; queryMock.mockClear(); });

  it("/api/schemes/sync only reads active schemes", async () => {
    await sync(new NextRequest("http://localhost/api/schemes/sync?since=0"));
    expect(calls.length).toBeGreaterThan(0);
    for (const sql of calls) { expect(sql.trim()).toMatch(/^select/i); expect(sql).not.toMatch(WRITE); }
    expect(calls[0]).toMatch(/status\s*=\s*'active'/);
  });

  it("/api/schemes/version counts only active schemes and only reads", async () => {
    await version();
    expect(calls[0]).toMatch(/status\s*=\s*'active'/);
    expect(calls[0]).not.toMatch(WRITE);
  });

  it("admin DELETE quarantines instead of deleting catalog rows", async () => {
    const res = await adminDelete(new NextRequest("http://localhost/api/admin/schemes/7", { method: "DELETE" }), { params: Promise.resolve({ id: "7" }) });
    expect(res.status).toBe(204);
    const sql = calls.join("\n");
    expect(sql).toMatch(/UPDATE schemes SET status = 'quarantined'/);
    expect(sql).not.toMatch(/DELETE FROM schemes/i);
  });
});

import fs from "node:fs";
import path from "node:path";

describe("no fake-data or destructive flows in the live tree", () => {
  const root = path.resolve(__dirname, "../../..");
  const files: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (["node_modules", ".next", ".git", "knowledge", "docs", "archive", "e2e-screenshots"].includes(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|mjs|js|json|ya?ml|py|sql)$/.test(e.name) && !/__tests__|lock|\.db$/.test(p) && !p.endsWith("tsconfig.tsbuildinfo")) files.push(p);
    }
  };
  ["web/src", "web/scripts", "web/db", "scripts", ".github", "mobile/src", "mobile/scripts"].forEach((d) => fs.existsSync(path.join(root, d)) && walk(path.join(root, d)));

  it("has no TRUNCATE / DROP TABLE and no fake-feed names outside the purge script", () => {
    const offenders = files.filter((f) => {
      const t = fs.readFileSync(f, "utf8");
      if (/purge-fake-schemes\.mjs$/.test(f)) return false;
      return /\bTRUNCATE\s+(?:TABLE\s+)?[a-z_]+|\bDROP\s+TABLE\b|large_scale_gov_crawler|open_gov_data|REAL_GOV_FEEDS/.test(t.replace(/\/\/.*$/gm, ""));
    });
    expect(offenders.map((f) => path.relative(root, f))).toEqual([]);
  });
});
