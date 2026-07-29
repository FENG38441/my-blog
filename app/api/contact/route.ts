export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getMessages, addMessage } from "@/lib/messages";
import { sendContactMail, type SendResult } from "@/lib/mail";

export const dynamic = "force-dynamic";

/** 读取全部留言（公开，用于页面实时展示对话） */
export async function GET() {
  return NextResponse.json({ messages: await getMessages() });
}

/** 访客提交留言：入库 + 触发邮件推送 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const nick = String(body.nick || "").trim();
  const contact = String(body.contact || "").trim();
  const content = String(body.content || "").trim();
  // 默认勾选同步邮件
  const syncEmail = body.syncEmail !== false;

  if (!content) {
    return NextResponse.json({ error: "留言内容不能为空" }, { status: 400 });
  }

  const msg = addMessage({
    role: "user",
    nick: nick || "匿名访客",
    contact,
    content,
    syncedEmail: syncEmail,
  });

  let mail: SendResult = { sent: false, reason: "未发送" };
  if (syncEmail) {
    mail = await sendContactMail({
      nick: msg.nick,
      contact,
      content,
      date: msg.createdAt,
    });
  }

  return NextResponse.json({
    ok: true,
    message: msg,
    mail,
  });
}
