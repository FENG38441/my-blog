export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { VISITOR_COOKIE, getSession, signVisitor } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * POST /api/auth/refresh
 * 使用 refresh_token 刷新过期的 access_token
 * 当前仅 Gitee 支持 refresh_token，GitHub token 永不过期
 */
export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit("auth-refresh", clientIp, 5, 60);
  if (!rateResult.allowed) {
    return NextResponse.json({ error: "请求过于频繁" }, { status: 429 });
  }

  const session = await getSession(req);
  if (!session.visitor) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { refreshToken } = session.visitor;
  if (!refreshToken) {
    return NextResponse.json(
      { error: "无可用的刷新令牌", code: "no_refresh_token" },
      { status: 400 }
    );
  }

  try {
    const CLIENT_ID = process.env.GITEE_CLIENT_ID!;
    const CLIENT_SECRET = process.env.GITEE_CLIENT_SECRET!;
    const REDIRECT_URI = `${req.nextUrl.origin}/api/auth/gitee/callback`;

    const tokenRes = await fetch("https://gitee.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
      }),
    });

    const tokenJson = await tokenRes.json() as {
      access_token?: string; refresh_token?: string;
      expires_in?: number; error?: string;
    };

    if (!tokenJson.access_token) {
      return NextResponse.json(
        { error: "刷新令牌失败，请重新登录", code: "refresh_failed" },
        { status: 401 }
      );
    }

    const expiresIn = tokenJson.expires_in || 86400;
    const tokenExpiresAt = Date.now() + expiresIn * 1000;

    // 重新签发 Cookie
    const cookie = await signVisitor({
      login: session.visitor.login,
      name: session.visitor.name,
      avatar: session.visitor.avatar,
      email: session.visitor.email,
      provider: "gitee",
      accessToken: tokenJson.access_token,
      refreshToken: tokenJson.refresh_token || refreshToken,
      tokenExpiresAt,
    });

    const res = NextResponse.json({
      ok: true,
      expiresAt: tokenExpiresAt,
    });

    res.cookies.set(VISITOR_COOKIE, cookie, {
      httpOnly: true, secure: true, sameSite: "lax", path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("[auth/refresh] error:", err);
    return NextResponse.json({ error: "刷新失败" }, { status: 502 });
  }
}
