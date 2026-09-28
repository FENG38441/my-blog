import { NextRequest, NextResponse } from "next/server";
import { VISITOR_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import {
  ADMIN_COOKIE,
  destroyAdminSession,
  getCookieValue,
  logAudit,
} from "@/lib/security";
export const runtime = "edge";

export async function POST(req: NextRequest) {
  // 销毁后台服务端会话（下次进入后台需重新完成密码 + MFA 验证）
  const sid = getCookieValue(req.headers.get("cookie"), ADMIN_COOKIE);
  if (sid) {
    await destroyAdminSession(sid);
    await logAudit(req, "logout");
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(VISITOR_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
