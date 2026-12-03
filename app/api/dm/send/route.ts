import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isKnownIdentity } from "@/lib/account";
import { getOwnerUsernames } from "@/lib/auth";
import { sendDm } from "@/lib/dm";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/security";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** POST /api/dm/send —— 发送私信 {to, content} */
export async function POST(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  // 邮箱注册账号未验证邮箱前不得发私信（OAuth / 存量账号默认已验证）
  if (
    session.visitor?.provider === "email" &&
    session.visitor.verified === false
  ) {
    return NextResponse.json(
      {
        error: "EMAIL_NOT_VERIFIED",
        message: "请先点击验证邮件中的链接完成邮箱验证",
      },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit("dm_send", `${me}:${ip}`, 20, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_REQUESTS", retryAfter: rl.retryAfter },
      { status: 429 }
    );
  }

  let body: { to?: string; content?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_JSON" }, { status: 400 });
  }

  const to = (body.to || "").trim();
  const content = (body.content || "").trim();
  if (!to || !content) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }
  if (content.length > 2000) {
    return NextResponse.json({ error: "CONTENT_TOO_LONG" }, { status: 400 });
  }
  if (to.toLowerCase() === me.toLowerCase()) {
    return NextResponse.json({ error: "CANNOT_SEND_TO_SELF" }, { status: 400 });
  }

  // 规则 6：单向私信——普通用户只能给站长发私信；任何私信都须有一方是站长，
  // 以此禁止普通用户之间互相私信（即使绕过前端直接调 API 也会被拒）。
  const ownerSet = getOwnerUsernames();
  // 用 session.creator（已校验 OAuth provider），不看用户名白名单，防邮箱账号冒充站长
  const meIsOwner = session.creator;
  const toIsOwner = ownerSet.has(to);
  if (!meIsOwner && !toIsOwner) {
    return NextResponse.json({ error: "RECIPIENT_FORBIDDEN" }, { status: 403 });
  }

  // 关键修复：normalize UID → canonical login
  // 白名单可能同时包含 UID（Vvv1940905115）和 login（dataspac）两种形式，
  // 都算 owner，但 dm_messages.recipient 必须存真实 users.username（canonical login）
  // 否则 creator（login=dataspac）永远看不到发给 UID 的消息
  let resolvedTo = to;
  if (toIsOwner) {
    const { getUserByUsername } = await import("@/lib/account");
    // 如果当前 to 在 users 表不存在，从 ownerSet 里找存在的那个
    const exists = await getUserByUsername(to);
    if (!exists) {
      for (const candidate of ownerSet) {
        if (candidate === to) continue;
        if (await getUserByUsername(candidate)) {
          resolvedTo = candidate;
          break;
        }
      }
    }
  }

  if (!(await isKnownIdentity(resolvedTo))) {
    return NextResponse.json({ error: "RECIPIENT_NOT_FOUND" }, { status: 404 });
  }

  try {
    const msg = await sendDm(me, resolvedTo, content);
    await logAudit(req, "dm_send", { actor: me, target: resolvedTo });
    return NextResponse.json({ ok: true, message: msg });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
