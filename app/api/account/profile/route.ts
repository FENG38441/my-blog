import { NextRequest, NextResponse } from "next/server";
import { getSession, createVisitorCookie, VISITOR_COOKIE } from "@/lib/auth";
import { getUserByUsername, updateUserProfile, ensureAccountTables, requireD1 } from "@/lib/account";
import { logAudit } from "@/lib/security";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** GET /api/account/profile —— 当前密码账号资料 */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  // OAuth 用户没有本地账号资料
  if (v.provider !== "password") {
    return NextResponse.json({ error: "NOT_PASSWORD_ACCOUNT" }, { status: 400 });
  }
  try {
    await ensureAccountTables();
    const row = await getUserByUsername(v.login);
    if (!row) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({
      login: row.username,
      displayName: row.display_name,
      bio: row.bio ?? "",
      createdAt: row.created_at,
    });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}

/** PATCH /api/account/profile —— 更新昵称/简介（仅本人） */
export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v || v.provider !== "password") {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body: { displayName?: string; bio?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_JSON" }, { status: 400 });
  }

  const displayName =
    body.displayName !== undefined ? body.displayName.trim() : undefined;
  const bio = body.bio !== undefined ? body.bio.trim() : undefined;

  if (displayName !== undefined && (displayName.length < 1 || displayName.length > 40)) {
    return NextResponse.json({ error: "INVALID_DISPLAY_NAME" }, { status: 400 });
  }
  if (bio !== undefined && bio.length > 200) {
    return NextResponse.json({ error: "INVALID_BIO" }, { status: 400 });
  }

  try {
    await ensureAccountTables();
    const user = await updateUserProfile(v.login, { displayName, bio });
    if (!user) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    await logAudit(req, "account_profile_update", { actor: v.login });
    // 资料变更后重发会话 cookie，让导航栏即时显示新昵称
    const cookieValue = await createVisitorCookie({
      login: user.login,
      name: user.displayName,
      provider: "password",
    });
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(VISITOR_COOKIE, cookieValue, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
