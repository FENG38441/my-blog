import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteCommentAsync } from "@/lib/engagement";
import { storage } from "@/lib/db";
import localEngagement from "@/data/engagement.json";
export const runtime = "edge";

// DELETE /api/works/[id]/comments/[commentId]
// 用户只能删自己的评论（login 匹配）；creator 可以删任意评论
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  const { id: workId, commentId } = await params;
  const session = await getSession(req);

  if (!session.visitor && !session.creator) {
    return NextResponse.json({ error: "请登录" }, { status: 401 });
  }

  // 查评论归属
  let commentLogin: string | null = null;
  try {
    if (storage.useD1) {
      const rows = (
        await storage.db!
          .prepare("SELECT login FROM comments WHERE id = ?1 AND work_id = ?2")
          .bind(commentId, workId)
          .all<{ login: string }>()
      ).results;
      commentLogin = rows[0]?.login ?? null;
    } else {
      // 本地 fallback：直接查 engagement.json（只读快照）
      const store = localEngagement as Record<string, { comments: { id: string; login: string }[] }>;
      commentLogin = store[workId]?.comments.find((c) => c.id === commentId)?.login ?? null;
    }
  } catch (e) {
    console.warn("[comment-delete] 查询失败：", e);
    return NextResponse.json({ error: "服务器异常" }, { status: 500 });
  }

  if (!commentLogin) {
    return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  }

  // 权限：creator 随便删，visitor 只能删自己的
  if (session.visitor && commentLogin !== session.visitor.login) {
    return NextResponse.json({ error: "无权删除他人评论" }, { status: 403 });
  }

  const ok = await deleteCommentAsync(commentId);
  if (!ok) {
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
