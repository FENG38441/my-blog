export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { addMessage } from "@/lib/messages";

export const dynamic = "force-dynamic";

/** 站长（已登录创作者）后台回复某条访客留言 */
export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.creator) {
    return NextResponse.json({ error: "无权限：仅创作者可回复" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const content = String(body.content || "").trim();
  const parentId = body.parentId ? String(body.parentId) : undefined;

  if (!content) {
    return NextResponse.json({ error: "回复内容不能为空" }, { status: 400 });
  }

  const msg = addMessage({
    role: "creator",
    parentId,
    nick: "Brion",
    content,
    syncedEmail: false,
  });

  return NextResponse.json({ ok: true, message: msg });
}
