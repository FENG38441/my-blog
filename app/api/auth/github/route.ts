import { NextRequest, NextResponse } from "next/server";
import { randomHex } from "@/lib/auth";
export const runtime = "edge";

export async function GET(req: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: "GitHub OAuth 未配置" },
      { status: 500 }
    );
  }

  // 优先使用显式配置的站点源（APP_ORIGIN），避免反代/预览域名导致 redirect_uri 漂移
  const redirectUri = `${process.env.APP_ORIGIN || req.nextUrl.origin}/api/auth/github/callback`;
  const state = randomHex(16);

  // 不带 prompt=consent：已授权过的用户（Existing access）会被 GitHub 渲染
  // 一个 Authorize 按钮永久禁用的确认页导致登录卡死；省略该参数时 GitHub
  // 对已授权用户直接 302 带 code 回跳，登录一步完成
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    state,
  });

  const res = NextResponse.redirect(
    `https://github.com/login/oauth/authorize?${params.toString()}`
  );

  // 设置 state Cookie 用于回调验证（5分钟有效）
  res.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });

  return res;
}
