export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getMessages, addMessage } from "@/lib/messages";
import { sendContactMail, type SendResult } from "@/lib/mail";
import { contactSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ messages: await getMessages() });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  // Zod 校验 + 长度限制
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join("；") },
      { status: 400 }
    );
  }

  const { nick, contact, content, syncEmail } = parsed.data;

  const msg = addMessage({
    role: "user",
    nick,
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
