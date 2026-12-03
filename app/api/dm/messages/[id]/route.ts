import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteMessage } from "@/lib/dm";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** DELETE /api/dm/messages/[id] —— 删除单条消息（发送者或接收者均可） */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "MISSING_ID" }, { status: 400 });

  try {
    const n = await deleteMessage(me, id);
    if (n === 0) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ ok: true, deleted: n });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
