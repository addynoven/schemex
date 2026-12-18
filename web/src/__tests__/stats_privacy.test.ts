import { describe, it, expect, vi, beforeEach } from "vitest";

const queryMock = vi.fn();
vi.mock("@/lib/db", () => ({ query: (...a: unknown[]) => queryMock(...a) }));

import { GET } from "@/app/api/stats/route";

describe("public /api/stats privacy", () => {
  beforeEach(() => {
    queryMock.mockReset();
    queryMock.mockImplementation(async (sql: string) => {
      if (/FROM users/i.test(sql) && !/count\(/i.test(sql)) {
        return { rows: [{ id: 1, email: "leak@example.com", citizen_uid: "CIT-123456" }] };
      }
      return { rows: [{ count: "7" }] };
    });
  });

  it("returns only aggregate counts and never emails or citizen ids", async () => {
    const res = await GET();
    const body = await res.json();
    const text = JSON.stringify(body);
    expect(res.status).toBe(200);
    expect(body.counts).toEqual({ schemes: 7, users: 7, documents: 7, chatSessions: 7 });
    expect(body).not.toHaveProperty("recentUsers");
    expect(text).not.toMatch(/@/);
    expect(text).not.toMatch(/CIT-/);
    expect(text).not.toMatch(/aiven/i);
  });

  it("hides internal error details on failure", async () => {
    queryMock.mockRejectedValue(new Error("getaddrinfo ENOTFOUND secret-host"));
    const res = await GET();
    const text = JSON.stringify(await res.json());
    expect(res.status).toBe(500);
    expect(text).not.toMatch(/ENOTFOUND|secret-host/);
  });
});
