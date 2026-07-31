export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { addMessage } from "@/lib/messages";
import { replySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.creator) {
    return NextResponse.json({ error: "无权限：仅创作者可回复" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join("；") },
      { status: 400 }
    );
  }

  const { content, parentId } = parsed.data;

  const msg = addMessage({
    role: "creator",
    parentId,
    nick: "Brion",
    content,
    syncedEmail: false,
  });

  return NextResponse.json({ ok: true, message: msg });
}
