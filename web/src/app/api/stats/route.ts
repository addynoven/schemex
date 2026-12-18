import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET /api/stats — public, aggregate counts only. Never return user-level data (emails, ids).
export async function GET() {
  const start = Date.now();
  try {
    const [schemesCount, usersCount, docsCount, chatsCount] = await Promise.all([
      query<{ count: string }>("SELECT count(*) FROM schemes WHERE status = 'active'"),
      query<{ count: string }>('SELECT count(*) FROM users'),
      query<{ count: string }>('SELECT count(*) FROM user_documents'),
      query<{ count: string }>('SELECT count(*) FROM chat_sessions'),
    ]);

    return NextResponse.json({
      status: 'healthy',
      pingMs: Date.now() - start,
      counts: {
        schemes: Number(schemesCount.rows[0]?.count || 0),
        users: Number(usersCount.rows[0]?.count || 0),
        documents: Number(docsCount.rows[0]?.count || 0),
        chatSessions: Number(chatsCount.rows[0]?.count || 0),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to query stats:', error);
    return NextResponse.json({ status: 'unhealthy', error: 'Failed to load stats' }, { status: 500 });
  }
}
