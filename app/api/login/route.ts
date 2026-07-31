export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, createCreatorToken, verifyPassword } from "@/lib/auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  // ---------- 限流：每 IP 每分钟最多 5 次尝试 ----------
  const limit = checkRateLimit(req, "login", { windowMs: 60_000, max: 5 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `尝试过于频繁，请 ${Math.ceil(limit.resetMs / 1000)} 秒后重试` },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(limit.resetMs / 1000)),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  let password = "";
  try {
    const body = (await req.json()) as { password?: string };
    password = body.password || "";
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  if (!verifyPassword(password)) {
    return NextResponse.json(
      {
        error: "密码错误",
        retryAfter: Math.ceil(limit.resetMs / 1000),
      },
      {
        status: 401,
        headers: { "X-RateLimit-Remaining": String(limit.remaining) },
      }
    );
  }

  // 登录成功 → 清除该 IP 的限流计数
  resetRateLimit(req, "login");

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createCreatorToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
