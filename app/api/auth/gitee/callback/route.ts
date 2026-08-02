export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, VISITOR_COOKIE, signVisitor } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITEE_CLIENT_ID!;
  const CLIENT_SECRET = process.env.GITEE_CLIENT_SECRET!;
  const REDIRECT_URI = `https://www.bfbrion.top/api/auth/gitee/callback`;

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") || "";
  const saved = req.cookies.get(OAUTH_STATE_COOKIE)?.value || "";
  const [savedState, from] = saved.split("::");

  if (!code || !savedState || savedState !== state) {
    return NextResponse.redirect(new URL("/login?error=oauth_state", req.url));
  }

  try {
    // 1. 换取 access_token（Gitee 同时返回 refresh_token）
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
    const tokenJson = await tokenRes.json() as {
      access_token?: string; refresh_token?: string;
      expires_in?: number; error?: string;
    };
    const accessToken = tokenJson.access_token;
    const refreshToken = tokenJson.refresh_token;
    if (!accessToken) {
      return NextResponse.redirect(new URL("/login?error=oauth_token", req.url));
    }

    // Gitee token 默认 24 小时过期
    const expiresIn = tokenJson.expires_in || 86400;
    const tokenExpiresAt = Date.now() + expiresIn * 1000;

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": "myblog",
    };

    // 2. 并行获取完整用户公开信息：基本信息 + 邮箱 + 仓库 + 组织
    const [userRes, emailsRes, reposRes, orgsRes] = await Promise.all([
      fetch("https://gitee.com/api/v5/user", { headers }),
      fetch("https://gitee.com/api/v5/emails?access_token=" + accessToken, { headers }),
      fetch("https://gitee.com/api/v5/user/repos?per_page=10&sort=updated&access_token=" + accessToken, { headers }),
      fetch("https://gitee.com/api/v5/user/orgs?access_token=" + accessToken, { headers }),
    ]);

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=oauth_user", req.url));
    }

    const user = await userRes.json() as {
      login: string; name?: string; avatar_url?: string;
      email?: string; bio?: string; company?: string;
      blog?: string; location?: string;
      public_repos?: number; public_gists?: number;
      followers?: number; following?: number;
      created_at?: string;
    };
    const emails = emailsRes.ok ? await emailsRes.json() as Array<{ email: string; state: string; scope: string[] }> : [];
    const repos = reposRes.ok ? await reposRes.json() as Array<{ full_name: string; description: string; html_url: string; stargazers_count: number; language: string }> : [];
    const orgs = orgsRes.ok ? await orgsRes.json() as Array<{ login: string; avatar_url: string; description: string }> : [];

    // 3. 签发包含 access_token 的 HMAC 签名 Cookie
    const cookie = await signVisitor({
      login: user.login,
      name: user.name || user.login,
      avatar: user.avatar_url || "",
      email: user.email || "",
      provider: "gitee",
      accessToken,
      refreshToken: refreshToken || "",
      tokenExpiresAt,
    });

    const res = NextResponse.redirect(new URL(from || "/", req.url));
    res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(VISITOR_COOKIE, cookie, {
      httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("[gitee callback] OAuth error:", err);
    return NextResponse.redirect(new URL("/login?error=oauth_fail", req.url));
  }
}
