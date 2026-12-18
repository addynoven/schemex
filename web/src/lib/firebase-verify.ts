import { createHash, randomBytes } from "node:crypto";
import { query } from "@/lib/db";
import { FIREBASE_WEB_API_KEY } from "@/lib/firebase-config";

export interface VerifiedFirebaseUser {
  email: string;
  emailVerified: boolean;
  uid: string;
}

const cache = new Map<string, { user: VerifiedFirebaseUser | null; expires: number }>();
const TTL_MS = 5 * 60 * 1000;

/**
 * Verifies a Firebase ID token through the Identity Toolkit lookup endpoint
 * (Google validates signature, expiry and project). Returns null if invalid.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || idToken.split(".").length !== 3 || idToken.length > 4096) return null;
  const key = createHash("sha256").update(idToken).digest("hex");
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.user;

  let user: VerifiedFirebaseUser | null = null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        users?: { localId?: string; email?: string; emailVerified?: boolean }[];
      };
      const u = data.users?.[0];
      if (u?.email && u.localId) {
        user = { email: u.email.trim().toLowerCase(), emailVerified: Boolean(u.emailVerified), uid: u.localId };
      }
    } else if (res.status >= 500) {
      return null; // transient upstream failure: do not cache
    }
  } catch {
    return null;
  }
  if (cache.size > 500) cache.clear();
  cache.set(key, { user, expires: Date.now() + TTL_MS });
  return user;
}

/** Returns the users.id for an email, creating a citizen account (no usable password) if needed. */
export async function findOrCreateUserByEmail(email: string, authProvider = "google"): Promise<number> {
  const clean = email.trim().toLowerCase();
  const existing = await query<{ id: number }>("SELECT id FROM users WHERE LOWER(email) = $1", [clean]);
  if (existing.rows[0]) return existing.rows[0].id;

  const citizenUid = `CIT-${randomBytes(5).toString("hex").toUpperCase()}`;
  const created = await query<{ id: number }>(
    `INSERT INTO users (email, role, is_verified, citizen_uid, hashed_password, auth_provider)
     VALUES ($1, 'citizen', true, $2, '!', $3)
     ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
     RETURNING id`,
    [clean, citizenUid, authProvider],
  );
  const id = created.rows[0].id;
  await query(
    `INSERT INTO profiles (user_id, full_name) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING`,
    [id, clean.split("@")[0] || "Citizen"],
  );
  return id;
}
