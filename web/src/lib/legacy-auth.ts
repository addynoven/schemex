import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { verifyFirebaseIdToken, findOrCreateUserByEmail } from "@/lib/firebase-verify";

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not configured");
  return value;
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function createAccessToken(
  userId: number,
  role: string,
  expiresInSeconds: number = 30 * 86400 // 30 days persistent session
): string {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({
    sub: String(userId),
    role,
    type: "access",
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  });
  return `${header}.${payload}.${sign(`${header}.${payload}`)}`;
}

export function createRefreshToken(
  userId: number,
  expiresInSeconds: number = 90 * 86400 // 90 days rolling refresh window
): string {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({
    sub: String(userId),
    type: "refresh",
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  });
  return `${header}.${payload}.${sign(`${header}.${payload}`)}`;
}

export function getToken(request: NextRequest): string | null {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value.slice(7) : null;
}

export function getUserIdFromToken(token: string, allowRefresh = false): number | null {
  try {
    const [header, payload, signature] = token.split(".");
    if (!header || !payload || !signature) return null;
    const expected = sign(`${header}.${payload}`);
    const expectedBuffer = Buffer.from(expected);
    const actualBuffer = Buffer.from(signature);
    if (
      expectedBuffer.length !== actualBuffer.length ||
      !timingSafeEqual(expectedBuffer, actualBuffer)
    )
      return null;
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { sub?: string; exp?: number; type?: string };
    if (data.type === "refresh" && !allowRefresh) return null;
    if (!data.sub || !data.exp || data.exp < Math.floor(Date.now() / 1000))
      return null;
    return Number(data.sub) || null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(request: NextRequest) {
  const token = getToken(request);
  let userId = token ? getUserIdFromToken(token) : null;
  if (!userId && token) {
    // Mobile clients authenticate with a Firebase ID token instead of our own JWT.
    const fb = await verifyFirebaseIdToken(token);
    if (fb?.emailVerified) userId = await findOrCreateUserByEmail(fb.email, "firebase");
  }
  if (!userId) return null;
  const result = await query(
    `
    SELECT u.id, u.email, u.phone, u.role, u.is_verified, u.citizen_uid, u.household_uid,
           p.full_name, p.date_of_birth, p.gender, p.state, p.district,
           p.annual_income, p.occupation, p.caste_category, p.residence_area,
           p.marital_status, p.has_land, p.is_differently_abled
    FROM users u
    LEFT JOIN profiles p ON p.user_id = u.id
    WHERE u.id = $1
  `,
    [userId],
  );
  return result.rows[0] || null;
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  if (!password || !hash) return false;
  if (!/^\$2[aby]\$/.test(hash)) return false; // only bcrypt hashes are valid; no plaintext/placeholder passwords
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
