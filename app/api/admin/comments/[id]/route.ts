import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteCommentAsync } from "@/lib/engagement";
import { logAudit, requireOwner } from "@/lib/security";

export const runtime = "edge";

/** 后台：删除评论（高危操作，二次确认由前端负责） */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(req);
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id } = await params;
  const ok = await deleteCommentAsync(id);
  if (!ok) {
    return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  }

  // 审计：评论删除
  await logAudit(req, "comment_delete", {
    actor: guard.login,
    target: id,
  });
  return NextResponse.json({ ok: true });
}
