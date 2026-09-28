import { NextRequest, NextResponse } from "next/server";
import { createVisitorCookie, VISITOR_COOKIE } from "@/lib/auth";
import { getUserByUsername, verifyPassword, ensureAccountTables, requireD1 } from "@/lib/account";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/security";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** POST /api/account/login —— 密码登录 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit("account_login", ip, 10, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_REQUESTS", retryAfter: rl.retryAfter },
      { status: 429 }
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_JSON" }, { status: 400 });
  }

  const username = (body.username || "").trim();
  const password = body.password || "";
  if (!username || !password) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  try {
    await ensureAccountTables();
    requireD1();
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }

  const row = await getUserByUsername(username);
  // 统一失败响应，防用户名枚举
  const invalid = NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
  if (!row) return invalid;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return invalid;

  await logAudit(req, "account_login", { actor: username });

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
}
