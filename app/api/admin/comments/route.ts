import { NextRequest, NextResponse } from "next/server";
import { getSession, isOwner } from "@/lib/auth";
import { getAllCommentsAsync } from "@/lib/engagement";
export const runtime = "edge";

export const dynamic = "force-dynamic";

/** 后台：获取全站评论列表 */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const url = new URL(req.url);
  const limit = Math.min(500, Number(url.searchParams.get("limit") || 200));
  const comments = await getAllCommentsAsync(limit);
  return NextResponse.json({ comments });
}
