export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { randomHex, OAUTH_STATE_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITEE_CLIENT_ID!;
  if (!CLIENT_ID) {
    return NextResponse.json({ error: "gitee_not_configured" }, { status: 500 });
  }

  const from = req.nextUrl.searchParams.get("from") || "/";
  const state = randomHex(16);
  const redirectUri = `https://www.bfbrion.top/api/auth/gitee/callback`;

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "user_info emails",
    state,
  });
  const authUrl = `https://gitee.com/oauth/authorize?${params.toString()}`;

  const accept = req.headers.get("accept") || "";
  // 浏览器页面导航走 302 重定向，fetch 请求返回 JSON
  const isBrowserNav = accept.includes("text/html");

  if (isBrowserNav) {
    const res = NextResponse.redirect(authUrl);
    res.cookies.set(OAUTH_STATE_COOKIE, `${state}::${from}`, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 10,
    });
    return res;
  }

  const res = NextResponse.json({ url: authUrl });
  res.cookies.set(OAUTH_STATE_COOKIE, `${state}::${from}`, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
  return res;
}
