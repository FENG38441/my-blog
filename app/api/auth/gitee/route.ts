import { NextRequest, NextResponse } from "next/server";
import { randomHex } from "@/lib/auth";
export const runtime = "edge";

export async function GET(req: NextRequest) {
  const clientId = process.env.GITEE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: "Gitee OAuth 未配置" },
      { status: 500 }
    );
  }

  // 优先使用显式配置的站点源（APP_ORIGIN），避免反代/预览域名导致 redirect_uri 漂移
  const redirectUri = `${process.env.APP_ORIGIN || req.nextUrl.origin}/api/auth/gitee/callback`;
  const state = randomHex(16);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    state,
  });

  const res = NextResponse.redirect(
    `https://gitee.com/oauth/authorize?${params.toString()}`
  );

  res.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });

  return res;
}
