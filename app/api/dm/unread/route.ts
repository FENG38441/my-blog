import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { unreadTotal } from "@/lib/dm";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** GET /api/dm/unread —— 全站未读私信总数（导航栏红点） */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) {
    return NextResponse.json({ unread: 0 });
  }
  try {
    const unread = await unreadTotal(me);
    return NextResponse.json({ unread });
  } catch {
    return NextResponse.json({ unread: 0 });
  }
}
