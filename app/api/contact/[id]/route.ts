export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifyCreator } from "@/lib/auth";
import { deleteMessage } from "@/lib/messages";

export const dynamic = "force-dynamic";

/** 删除一条留言（仅创作者） */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!(await verifyCreator(token))) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const withReplies = req.nextUrl.searchParams.get("withReplies") !== "false";
  const ok = deleteMessage(params.id, withReplies);
  if (!ok) {
    return NextResponse.json({ error: "留言不存在" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
