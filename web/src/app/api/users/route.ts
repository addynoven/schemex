import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authorize, isDenied } from '@/lib/route-auth';

const COLUMNS = 'id, email, phone, role, is_verified, citizen_uid, household_uid, auth_provider, created_at, updated_at';

function parseEqParam(val: string | null): string | null {
  if (!val) return null;
  return val.startsWith('eq.') ? decodeURIComponent(val.slice(3)) : val;
}

// GET /api/users — a caller sees only their own row; admins may filter across users.
export async function GET(request: NextRequest) {
  try {
    const auth = await authorize(request, null);
    if (isDenied(auth)) return auth;
    const { searchParams } = new URL(request.url);

    let sql = `SELECT ${COLUMNS} FROM users WHERE 1=1`;
    const params: unknown[] = [];

    if (auth.isAdmin) {
      const email = parseEqParam(searchParams.get('email'));
      const id = parseEqParam(searchParams.get('id'));
      if (email) {
        params.push(email.trim().toLowerCase());
        sql += ` AND LOWER(email) = $${params.length}`;
      }
      if (id) {
        params.push(Number(id));
        sql += ` AND id = $${params.length}`;
      }
    } else {
      params.push(auth.user.id);
      sql += ` AND id = $${params.length}`;
    }

    sql += ' ORDER BY id DESC LIMIT 50';
    const res = await query(sql, params);
    return NextResponse.json(res.rows);
  } catch (error) {
    console.error('Failed to query users:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST /api/users — idempotent "ensure my row exists" for the authenticated caller.
// Identity, role and verification are never taken from the request body.
export async function POST(request: NextRequest) {
  try {
    const auth = await authorize(request, null);
    if (isDenied(auth)) return auth;
    const body = await request.json().catch(() => ({}));
    const phone = body.phone ? String(body.phone).slice(0, 32) : null;
    const res = await query(
      `UPDATE users SET phone = COALESCE($2, phone), updated_at = NOW() WHERE id = $1 RETURNING ${COLUMNS}`,
      [auth.user.id, phone],
    );
    return NextResponse.json(res.rows, { status: 201 });
  } catch (error) {
    console.error('Failed to create user:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH /api/users — update the caller's own phone number.
export async function PATCH(request: NextRequest) {
  try {
    const auth = await authorize(request, null);
    if (isDenied(auth)) return auth;
    const body = await request.json().catch(() => ({}));
    const phone = body.phone ? String(body.phone).slice(0, 32) : null;
    const res = await query(
      `UPDATE users SET phone = COALESCE($2, phone), updated_at = NOW() WHERE id = $1
       RETURNING id, email, phone, role, is_verified, citizen_uid, updated_at`,
      [auth.user.id, phone],
    );
    return NextResponse.json(res.rows);
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
