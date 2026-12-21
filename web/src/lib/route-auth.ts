import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/legacy-auth";

export interface AuthContext {
  user: { id: number; email: string; role: string; citizen_uid?: string; [k: string]: unknown };
  /** The user id the request is allowed to act on (the caller, or any user for admins). */
  userId: number;
  isAdmin: boolean;
}

/**
 * Authenticates the request (our JWT or a Firebase ID token). If the client names a user
 * (user_id param/body), it must be the caller unless the caller is an admin.
 * Returns an AuthContext, or a 401/403 NextResponse the route should return as-is.
 */
export async function authorize(
  request: NextRequest,
  claimedUserId?: number | string | null,
): Promise<AuthContext | NextResponse> {
  const user = (await getAuthenticatedUser(request)) as AuthContext["user"] | null;
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const isAdmin = user.role === "admin";
  const claimed = claimedUserId === undefined || claimedUserId === null || claimedUserId === "" ? null : Number(claimedUserId);
  if (claimed !== null && claimed !== user.id && !isAdmin) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  return { user, userId: claimed ?? user.id, isAdmin };
}

export function isDenied(v: AuthContext | NextResponse): v is NextResponse {
  return v instanceof NextResponse;
}
