import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { authorize, isDenied } from '@/lib/route-auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await authorize(request, null);
    if (isDenied(auth)) return auth;
    const body = await request.json().catch(() => ({}));
    // Users may only delete themselves; admins may name another user.
    const resolvedUserId = auth.isAdmin && Number(body.userId) ? Number(body.userId) : auth.user.id;

    // Cascade delete: chat_messages, chat_sessions, user_documents, profiles, users
    await query(
      `DELETE FROM chat_messages WHERE session_id IN (SELECT id FROM chat_sessions WHERE user_id = $1)`,
      [resolvedUserId]
    );
    await query('DELETE FROM chat_sessions WHERE user_id = $1', [resolvedUserId]);
    await query('DELETE FROM user_documents WHERE user_id = $1', [resolvedUserId]);
    await query('DELETE FROM profiles WHERE user_id = $1', [resolvedUserId]);
    await query('DELETE FROM users WHERE id = $1', [resolvedUserId]);

    return NextResponse.json({
      success: true,
      message: `User ${resolvedUserId} and all associated data permanently purged.`,
      purgedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Failed to purge user:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
