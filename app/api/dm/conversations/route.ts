import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listConversations } from "@/lib/dm";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** GET /api/dm/conversations —— 会话列表（最近在前） */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const conversations = await listConversations(me);
    return NextResponse.json({ conversations });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
