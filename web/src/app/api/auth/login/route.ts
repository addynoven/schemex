import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { createAccessToken, createRefreshToken, verifyPassword } from "@/lib/legacy-auth";
import { findOrCreateUserByEmail, verifyFirebaseIdToken } from "@/lib/firebase-verify";
import { rateLimit, clientKey } from "@/lib/rate-limit";

function tokens(userId: number, role: string) {
  return {
    access_token: createAccessToken(userId, role, 30 * 86400),
    refresh_token: createRefreshToken(userId, 90 * 86400),
    token_type: "bearer",
  };
}

const INVALID = () =>
  NextResponse.json(
    { error: "AUTHENTICATION_FAILED", message: "Invalid email or password" },
    { status: 401 },
  );

export async function POST(request: NextRequest) {
  const limited = rateLimit(`login:${clientKey(request)}`, 10, 60_000);
  if (limited) return limited;
  try {
    const body = await request.json().catch(() => ({}));
    const { email, password, auth_provider, id_token } = body as Record<string, unknown>;

    // Google sign-in: the Firebase ID token is the only proof of identity.
    if (auth_provider === "google") {
      const verified = typeof id_token === "string" ? await verifyFirebaseIdToken(id_token) : null;
      if (!verified || !verified.emailVerified) {
        return NextResponse.json(
          { error: "INVALID_TOKEN", message: "Google authentication token verification failed." },
          { status: 401 },
        );
      }
      const userId = await findOrCreateUserByEmail(verified.email, "google");
      const role = await query<{ role: string }>("SELECT role FROM users WHERE id = $1", [userId]);
      return NextResponse.json(tokens(userId, role.rows[0]?.role || "citizen"));
    }

    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    if (!cleanEmail || cleanPassword.length < 6) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "Email and password (min 6 characters) are required" },
        { status: 400 },
      );
    }

    const result = await query<{ id: number; role: string; hashed_password: string }>(
      "SELECT id, role, hashed_password FROM users WHERE LOWER(email) = $1",
      [cleanEmail],
    );
    const user = result.rows[0];
    if (!user || !(await verifyPassword(cleanPassword, user.hashed_password))) return INVALID();
    return NextResponse.json(tokens(user.id, user.role));
  } catch (error) {
    console.error("Failed to authenticate user:", error);
    return NextResponse.json({ error: "Failed to authenticate user" }, { status: 500 });
  }
}
