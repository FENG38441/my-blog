import { NextRequest, NextResponse } from "next/server";
import { getSession, createVisitorCookie, VISITOR_COOKIE, getOwnerUsernames } from "@/lib/auth";
import { USERNAME_RE, hashPassword, createUser, getUserByUsername, ensureAccountTables, requireD1 } from "@/lib/account";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/security";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** POST /api/account/register —— 密码注册（成功后直接登录） */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit("account_register", ip, 5, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_REQUESTS", retryAfter: rl.retryAfter },
      { status: 429 }
    );
  }

  let body: { username?: string; password?: string; displayName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_JSON" }, { status: 400 });
  }

  const username = (body.username || "").trim();
  const password = body.password || "";
  const displayName = (body.displayName || "").trim();

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json({ error: "INVALID_USERNAME" }, { status: 400 });
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "INVALID_PASSWORD" }, { status: 400 });
  }
  // 站长用户名保留（OAuth 白名单不开放注册）
  if (getOwnerUsernames().has(username)) {
    return NextResponse.json({ error: "USERNAME_RESERVED" }, { status: 409 });
  }

  try {
    await ensureAccountTables();
    requireD1();
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }

  try {
    const existing = await getUserByUsername(username);
    if (existing) {
      return NextResponse.json({ error: "USERNAME_TAKEN" }, { status: 409 });
    }
    const passwordHash = await hashPassword(password);
    const row = await createUser({
      username,
      displayName: displayName || username,
      passwordHash,
    });
    await logAudit(req, "account_register", {
      actor: username,
      detail: `display_name=${row.display_name}`,
    });

    const cookieValue = await createVisitorCookie({
      login: username,
      name: row.display_name,
      provider: "password",
    });
    const res = NextResponse.json({
      ok: true,
      visitor: { login: username, name: row.display_name, provider: "password" },
    });
    res.cookies.set(VISITOR_COOKIE, cookieValue, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "USERNAME_TAKEN" }, { status: 409 });
    }
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
