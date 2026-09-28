import { NextRequest, NextResponse } from "next/server";
import { getMessages, addMessage } from "@/lib/messages";
import { sendContactMail, type SendResult } from "@/lib/mail";
import { contactSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSession } from "@/lib/auth";
import { requireOwner } from "@/lib/security";
export const runtime = "edge";

export const dynamic = "force-dynamic";

const RATE_LIMIT_STORE = "contact_api";
const MAX_REQUESTS = 10;
const WINDOW_SECONDS = 60;

export async function GET(req: NextRequest) {
  // R-H1：留言读取仅限白名单创作者（含访客联系方式，属敏感数据）
  const guard = requireOwner(await getSession(req));
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }
  return NextResponse.json({ messages: await getMessages() });
}

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(RATE_LIMIT_STORE, clientIp, MAX_REQUESTS, WINDOW_SECONDS);

  if (!rateResult.allowed) {
    return NextResponse.json(
      {
        error: "请求过于频繁，请稍后再试",
        retryAfter: rateResult.retryAfter,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? WINDOW_SECONDS),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(rateResult.resetAt / 1000)),
        },
      }
    );
  }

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

  const msg = await addMessage({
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
