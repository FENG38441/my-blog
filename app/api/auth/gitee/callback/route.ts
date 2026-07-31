export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, VISITOR_COOKIE, signVisitor } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITEE_CLIENT_ID || "565066cd1a4eec90253bf94103fc53e710e1875a9d893bf7694d65a63a376490";
  const CLIENT_SECRET = process.env.GITEE_CLIENT_SECRET || "a4a80d1b0402822746804f04982a05c1b840238f9b511298a9990f83d07afd8a";
  const REDIRECT_URI = `${req.nextUrl.origin}/api/auth/gitee/callback`;

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") || "";
  const saved = req.cookies.get(OAUTH_STATE_COOKIE)?.value || "";
  const [savedState, from] = saved.split("::");

  if (!code || !savedState || savedState !== state) {
    return NextResponse.redirect(new URL("/login?error=oauth_state", req.url));
  }

  try {
    const tokenRes = await fetch("https://gitee.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
      }),
    });
    const tokenJson = await tokenRes.json() as { access_token?: string; error?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.redirect(new URL("/login?error=oauth_token", req.url));
    }

    const userRes = await fetch("https://gitee.com/api/v5/user", {
      headers: { Authorization: `Bearer ${accessToken}`, "User-Agent": "myblog" },
    });
    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=oauth_user", req.url));
    }
    const user = await userRes.json() as { login: string; name?: string; avatar_url?: string };

    const cookie = await signVisitor({
      login: user.login,
      name: user.name || user.login,
      avatar: user.avatar_url || "",
    });

    const res = NextResponse.redirect(new URL(from || "/", req.url));
    res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(VISITOR_COOKIE, cookie, {
      httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error("[gitee callback] OAuth error:", err);
    return NextResponse.redirect(new URL("/login?error=oauth_fail", req.url));
  }
}
