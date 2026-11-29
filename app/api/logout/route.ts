import { NextRequest, NextResponse } from "next/server";
import { VISITOR_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { logAudit } from "@/lib/security";
export const runtime = "edge";

export async function POST(req: NextRequest) {
  await logAudit(req, "logout");

  const res = NextResponse.json({ ok: true });
  res.cookies.set(VISITOR_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  // 清理历史遗留的后台 MFA 会话 Cookie（后台二次验证已移除，仅作旧数据清理）
  res.cookies.set("myblog_admin", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
