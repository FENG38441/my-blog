import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { clearConversation } from "@/lib/dm";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** DELETE /api/dm/conversation?user=xxx —— 清理与某人的全部对话 */
export async function DELETE(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const other = req.nextUrl.searchParams.get("user")?.trim();
  if (!other) return NextResponse.json({ error: "MISSING_USER" }, { status: 400 });
  if (other.toLowerCase() === me.toLowerCase())
    return NextResponse.json({ error: "CANNOT_CLEAR_SELF" }, { status: 400 });

  try {
    const n = await clearConversation(me, other);
    return NextResponse.json({ ok: true, deleted: n });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
