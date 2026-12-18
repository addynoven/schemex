import { describe, it, expect, vi, beforeEach } from "vitest";

const userMock = vi.fn();
vi.mock("@/lib/legacy-auth", () => ({ getAuthenticatedUser: (...a: unknown[]) => userMock(...a) }));

import { NextRequest, NextResponse } from "next/server";
import { authorize } from "@/lib/route-auth";

const req = () => new NextRequest("http://localhost/api/x");

describe("authorize()", () => {
  beforeEach(() => userMock.mockReset());

  it("401 without a valid session", async () => {
    userMock.mockResolvedValue(null);
    const r = await authorize(req(), 1);
    expect(r).toBeInstanceOf(NextResponse);
    expect((r as NextResponse).status).toBe(401);
  });

  it("403 when a citizen names another user's id", async () => {
    userMock.mockResolvedValue({ id: 5, email: "a@b.co", role: "citizen" });
    const r = await authorize(req(), 6);
    expect((r as NextResponse).status).toBe(403);
  });

  it("uses the caller's own id when none or their own is claimed", async () => {
    userMock.mockResolvedValue({ id: 5, email: "a@b.co", role: "citizen" });
    expect(await authorize(req(), null)).toMatchObject({ userId: 5 });
    expect(await authorize(req(), "5")).toMatchObject({ userId: 5 });
  });

  it("lets admins act on another user", async () => {
    userMock.mockResolvedValue({ id: 1, email: "root@b.co", role: "admin" });
    expect(await authorize(req(), 9)).toMatchObject({ userId: 9, isAdmin: true });
  });
});
