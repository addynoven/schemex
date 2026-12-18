import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcryptjs";

process.env.AUTH_SECRET = "test-secret";

const queryMock = vi.fn();
vi.mock("@/lib/db", () => ({ query: (...a: unknown[]) => queryMock(...a) }));
const verifyMock = vi.fn();
vi.mock("@/lib/firebase-verify", () => ({
  verifyFirebaseIdToken: (...a: unknown[]) => verifyMock(...a),
  findOrCreateUserByEmail: vi.fn(async () => 7),
}));

import { NextRequest } from "next/server";
import { verifyPassword, createAccessToken, createRefreshToken, getUserIdFromToken } from "@/lib/legacy-auth";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { resetRateLimits } from "@/lib/rate-limit";

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("password verification", () => {
  it("rejects the former hardcoded backdoor passwords", async () => {
    const hash = await bcrypt.hash("real-password", 4);
    for (const pw of ["AdminPass123!", "SecurePass123!", "CitizenPass123!"]) {
      expect(await verifyPassword(pw, hash)).toBe(false);
    }
    expect(await verifyPassword("real-password", hash)).toBe(true);
  });

  it("rejects plaintext or placeholder hashes", async () => {
    expect(await verifyPassword("GOOGLE_AUTH_MANAGED", "GOOGLE_AUTH_MANAGED")).toBe(false);
    expect(await verifyPassword("anything", "!")).toBe(false);
  });
});

describe("tokens", () => {
  it("does not accept a refresh token as an access token", () => {
    const refresh = createRefreshToken(5);
    expect(getUserIdFromToken(refresh)).toBeNull();
    expect(getUserIdFromToken(refresh, true)).toBe(5);
    expect(getUserIdFromToken(createAccessToken(5, "citizen"))).toBe(5);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    queryMock.mockReset();
    verifyMock.mockReset();
    resetRateLimits();
  });

  it("google sign-in without an id_token is rejected (no account takeover by email)", async () => {
    const res = await login(req({ email: "victim@example.com", auth_provider: "google" }));
    expect(res.status).toBe(401);
  });

  it("google sign-in with an unverifiable token is rejected", async () => {
    verifyMock.mockResolvedValue(null);
    const res = await login(req({ auth_provider: "google", id_token: "a.b.c" }));
    expect(res.status).toBe(401);
  });

  it("google sign-in with a verified token returns tokens for the token's email, not the body's", async () => {
    verifyMock.mockResolvedValue({ email: "real@example.com", emailVerified: true, uid: "u1" });
    queryMock.mockResolvedValue({ rows: [{ role: "citizen" }] });
    const res = await login(req({ email: "victim@example.com", auth_provider: "google", id_token: "a.b.c" }));
    expect(res.status).toBe(200);
    expect((await res.json()).access_token).toBeTruthy();
  });

  it("password login does not auto-create unknown users", async () => {
    queryMock.mockResolvedValue({ rows: [] });
    const res = await login(req({ email: "admin@example.com", password: "AdminPass123!" }));
    expect(res.status).toBe(401);
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it("rate-limits repeated attempts", async () => {
    queryMock.mockResolvedValue({ rows: [] });
    let last = 0;
    for (let i = 0; i < 12; i++) {
      last = (await login(req({ email: "a@b.co", password: "wrong-pass" }, { "x-forwarded-for": "9.9.9.9" }))).status;
    }
    expect(last).toBe(429);
  });
});

describe("POST /api/auth/register", () => {
  it("is disabled (Google-only sign-in)", async () => {
    expect((await register()).status).toBe(410);
  });
});
