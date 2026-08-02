export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  createCreatorToken,
  verifyPassword as verifyCreatorPassword,
} from "@/lib/auth";
import { getClientIp, checkRateLimit } from "@/lib/rate-limit";

// 密码登录：5 次 / 600 秒（10 分钟），防暴力破解
const LOGIN_MAX = 5;
const LOGIN_WINDOW_SEC = 10 * 60;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(
    "login",
    ip,
    LOGIN_MAX,
    LOGIN_WINDOW_SEC
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "尝试次数过多，请稍后再试", retryAfter: rate.retryAfter },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfter ?? 60) },
      }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const ok = await verifyCreatorPassword(body.password || "");

  if (!ok) {
    return NextResponse.json(
      { error: "密码错误", remaining: rate.remaining },
      { status: 401 }
    );
  }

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
