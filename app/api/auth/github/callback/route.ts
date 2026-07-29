export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getRequestContext } from "@cloudflare/next-on-pages";
import { OAUTH_STATE_COOKIE, VISITOR_COOKIE, signVisitor } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const ctx = getRequestContext();
  const CLIENT_ID = ctx.env.GITHUB_CLIENT_ID || process.env.GITHUB_CLIENT_ID || "";
  const CLIENT_SECRET = ctx.env.GITHUB_CLIENT_SECRET || process.env.GITHUB_CLIENT_SECRET || "";

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") || "";
  const saved = req.cookies.get(OAUTH_STATE_COOKIE)?.value || "";
  const [savedState, from] = saved.split("::");

  if (!code || !savedState || savedState !== state) {
    return NextResponse.redirect(new URL("/login?error=oauth_state", req.url));
  }

  try {
    // 兑换 access_token
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
      }),
    });
    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.redirect(new URL("/login?error=oauth_token", req.url));
    }

    // 获取用户信息
    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "myblog",
      },
    });
    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=oauth_user", req.url));
    }
    const user = await userRes.json();

    const cookie = await signVisitor({
      login: user.login,
      name: user.name || user.login,
      avatar: user.avatar_url || "",
    });

    const res = NextResponse.redirect(new URL(from || "/", req.url));
    res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(VISITOR_COOKIE, cookie, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error("[github callback] OAuth error:", err);
    return NextResponse.redirect(new URL("/login?error=oauth_fail", req.url));
  }
}
