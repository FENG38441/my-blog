import { NextRequest, NextResponse } from "next/server";
import { getSession, getOwnerUsernames } from "@/lib/auth";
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
  // 规则 5/6（防御）：普通用户只能查看与站长的对话，不能查看与其他普通用户的对话
  const ownerSet = getOwnerUsernames();
  // 用 session.creator（已校验 OAuth provider），不看用户名白名单，防邮箱账号冒充站长
  const meIsOwner = session.creator;
  const otherIsOwner = ownerSet.has(other);
  if (!meIsOwner && !otherIsOwner) {
    return NextResponse.json({ error: "RECIPIENT_FORBIDDEN" }, { status: 403 });
  }
  try {
    const messages = await getThread(me, other);
    return NextResponse.json({ messages });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
