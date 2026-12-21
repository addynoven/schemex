import { NextRequest, NextResponse } from "next/server";
import { generateAssistantReply, saveChatMessage } from "@/lib/chat-server";
import { query } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { authorize, isDenied, type AuthContext } from "@/lib/route-auth";

async function resolveSession(rawParam: string, auth: AuthContext) {
  const isNumeric = /^\d+$/.test(rawParam);
  let sessionRes;
  if (isNumeric) {
    sessionRes = await query(
      "SELECT id, user_id, title, session_uid FROM chat_sessions WHERE id = $1 OR session_uid = $2",
      [Number(rawParam), rawParam]
    );
  } else {
    sessionRes = await query(
      "SELECT id, user_id, title, session_uid FROM chat_sessions WHERE session_uid = $1",
      [rawParam]
    );
  }
  const row = sessionRes.rows[0];
  return row && (auth.isAdmin || row.user_id === auth.user.id) ? row : null;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    const auth = await authorize(request, null);
    if (isDenied(auth)) return auth;
    const limited = rateLimit(`advisor:${auth.user.id}`, 20, 60_000);
    if (limited) return limited;
    const rawParam = (await context.params).sessionId;
    const { content } = await request.json();

    if (!rawParam || !String(content || "").trim()) {
      return NextResponse.json(
        { error: "sessionId and content are required" },
        { status: 400 },
      );
    }

    let session = await resolveSession(rawParam, auth);

    // If session doesn't exist yet, auto-provision it
    if (!session) {
      const createRes = await query(
        `INSERT INTO chat_sessions (user_id, title, language_code, session_uid, created_at, updated_at)
         VALUES ($2, 'New Welfare Consultation', 'en', $1, NOW(), NOW())
         ON CONFLICT (session_uid) DO UPDATE SET updated_at = NOW() WHERE chat_sessions.user_id = EXCLUDED.user_id
         RETURNING id, user_id, title, session_uid`,
        [rawParam, auth.user.id]
      );
      session = createRes.rows[0];
      if (!session) return NextResponse.json({ error: "Chat session not found" }, { status: 404 });
    }

    const cleanContent = String(content).trim();

    // Auto-update default title to first user query snippet
    if (
      !session.title ||
      session.title === "New Welfare Consultation" ||
      session.title === "New Welfare Assistance" ||
      session.title.startsWith("New ")
    ) {
      const smartTitle =
        cleanContent.slice(0, 36) + (cleanContent.length > 36 ? "..." : "");
      await query(
        "UPDATE chat_sessions SET title = $1, updated_at = NOW() WHERE id = $2",
        [smartTitle, session.id],
      );
    }

    await saveChatMessage(session.id, "user", cleanContent);
    const reply = await generateAssistantReply(cleanContent, { returnDetails: true });
    const assistant = await saveChatMessage(session.id, "assistant", reply.content);

    return NextResponse.json({
      id: assistant.id,
      role: "assistant",
      content: assistant.content,
      citations: assistant.citations || [],
      created_at: assistant.created_at,
      metrics: reply.metrics,
      provider: reply.provider,
      is_degraded: reply.isDegraded,
    });
  } catch (error) {
    console.error("Failed to send chat message:", error);
    return NextResponse.json(
      { error: "Failed to send chat message" },
      { status: 500 },
    );
  }
}
