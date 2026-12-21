import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { authorize, isDenied } from '@/lib/route-auth';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = Number(searchParams.get("user_id")) || null;
    const auth = await authorize(request, userId);
    if (isDenied(auth)) return auth;
    const authedId = auth.userId;
    const documentId = Number((await context.params).id);
    if (!documentId) {
      return NextResponse.json(
        { error: "user_id and document id are required" },
        { status: 400 },
      );
    }

    const result = await query(
      "DELETE FROM user_documents WHERE id = $1 AND user_id = $2 RETURNING id",
      [documentId, authedId],
    );
    if (result.rowCount === 0)
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Failed to delete vault document:", error);
    return NextResponse.json(
      { error: "Failed to delete vault document" },
      { status: 500 },
    );
  }
}
