export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getComments, addComment } from "@/lib/engagement";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  return NextResponse.json({ comments: getComments(params.id) });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  // 仅访客（GitHub 登录）可评论
  if (!session.visitor) {
    return NextResponse.json({ error: "请使用 GitHub 登录后再评论" }, { status: 401 });
  }

  let body: { content?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const content = String(body.content || "").trim();
  if (!content) {
    return NextResponse.json({ error: "评论内容不能为空" }, { status: 400 });
  }

  const comment = addComment(params.id, {
    login: session.visitor.login,
    name: session.visitor.name,
    avatar: session.visitor.avatar,
    content,
  });
  return NextResponse.json({ ok: true, comment });
}
