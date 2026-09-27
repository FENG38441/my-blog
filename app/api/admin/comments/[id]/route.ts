import { NextRequest, NextResponse } from "next/server";
import { getSession, isOwner } from "@/lib/auth";
import { deleteCommentAsync } from "@/lib/engagement";
export const runtime = "edge";

/** 后台：删除评论 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id } = await params;
  const ok = await deleteCommentAsync(id);
  if (!ok) {
    return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
