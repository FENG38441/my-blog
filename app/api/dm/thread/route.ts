import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getThread } from "@/lib/dm";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** GET /api/dm/thread?user=xxx —— 与某人的完整对话（自动标记已读） */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const other = req.nextUrl.searchParams.get("user")?.trim();
  if (!other) {
    return NextResponse.json({ error: "MISSING_USER" }, { status: 400 });
  }
  if (other.toLowerCase() === me.toLowerCase()) {
    return NextResponse.json({ error: "CANNOT_CHAT_WITH_SELF" }, { status: 400 });
  }
  try {
    const messages = await getThread(me, other);
    return NextResponse.json({ messages });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
