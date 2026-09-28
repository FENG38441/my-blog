import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { addMessage } from "@/lib/messages";
import { replySchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit, resolveAdminSession } from "@/lib/security";
export const runtime = "edge";

export const dynamic = "force-dynamic";

const REPLY_RATE_STORE = "reply_api";
const REPLY_MAX_REQUESTS = 10;
const REPLY_WINDOW_SECONDS = 60;

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    REPLY_RATE_STORE,
    clientIp,
    REPLY_MAX_REQUESTS,
    REPLY_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "回复过于频繁，请稍后再试" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? REPLY_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  // 回复留言为后台写操作：要求 OAuth 创作者 + MFA 会话
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可回复", code: "mfa_required" }, { status: 401 });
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

  const msg = await addMessage({
    role: "creator",
    parentId,
    nick: "Brion",
    content,
    syncedEmail: false,
  });

  // 审计：创作者回复留言
  await logAudit(req, "contact_reply", {
    actor: guard.adminSession.login,
    target: parentId ?? "",
  });

  return NextResponse.json({ ok: true, message: msg });
}
