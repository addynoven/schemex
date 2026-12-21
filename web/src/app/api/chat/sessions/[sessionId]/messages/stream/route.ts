import { NextRequest } from "next/server";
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
  const auth = await authorize(request, null);
  if (isDenied(auth)) return auth;
  const limited = rateLimit(`advisor:${auth.user.id}`, 20, 60_000);
  if (limited) return limited;
  const rawParam = (await context.params).sessionId;
  const { content } = await request.json();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) =>
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
      try {
        if (!rawParam || !String(content || "").trim())
          throw new Error("sessionId and content are required");

        let session = await resolveSession(rawParam, auth);

        if (!session) {
          const userId = auth.user.id;
          const createRes = await query(
            `INSERT INTO chat_sessions (user_id, title, language_code, session_uid, created_at, updated_at)
             VALUES ($1, 'New Welfare Consultation', 'en', $2, NOW(), NOW())
             ON CONFLICT (session_uid) DO UPDATE SET updated_at = NOW() WHERE chat_sessions.user_id = EXCLUDED.user_id
             RETURNING id, user_id, title, session_uid`,
            [userId, rawParam]
          );
          session = createRes.rows[0];
          if (!session) throw new Error("Chat session not found");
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
        send({ type: "token", token: reply.content, citations: [] });
        send({
          type: "done",
          message_id: assistant.id,
          metrics: reply.metrics,
          provider: reply.provider,
          is_degraded: reply.isDegraded,
        });
      } catch (error) {
        console.error("Failed to stream chat message:", error);
        send({ type: "error", message: "Failed to stream chat message" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
