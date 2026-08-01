export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, VISITOR_COOKIE, signVisitor } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITHUB_CLIENT_ID!;
  const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET!;

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") || "";
  const saved = req.cookies.get(OAUTH_STATE_COOKIE)?.value || "";
  const [savedState, from] = saved.split("::");

  if (!code || !savedState || savedState !== state) {
    return NextResponse.redirect(new URL("/login?error=oauth_state", req.url));
  }

  try {
    // 1. 换取 access_token
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, code }),
    });
    const tokenJson = await tokenRes.json() as { access_token?: string; error?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.redirect(new URL("/login?error=oauth_token", req.url));
    }

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "myblog",
    };

    // 2. 并行获取完整用户公开信息：基本信息 + 邮箱 + 仓库 + 组织
    const [userRes, emailsRes, reposRes, orgsRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers }),
      fetch("https://api.github.com/user/emails", { headers }),
      fetch("https://api.github.com/user/repos?per_page=10&sort=updated", { headers }),
      fetch("https://api.github.com/user/orgs", { headers }),
    ]);

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=oauth_user", req.url));
    }

    const user = await userRes.json() as {
      login: string; name?: string; avatar_url?: string;
      email?: string; bio?: string; company?: string;
      blog?: string; location?: string; public_repos?: number;
      public_gists?: number; followers?: number; following?: number;
      created_at?: string;
    };
    const emails = emailsRes.ok ? await emailsRes.json() as Array<{ email: string; primary: boolean; verified: boolean }> : [];
    const repos = reposRes.ok ? await reposRes.json() as Array<{ full_name: string; description: string; html_url: string; stargazers_count: number; language: string }> : [];
    const orgs = orgsRes.ok ? await orgsRes.json() as Array<{ login: string; avatar_url: string; description: string }> : [];

    // GitHub OAuth token 无固定过期时间（除非用户撤销），设为 0 表示永不过期
    const primaryEmail = emails.find((e) => e.primary)?.email || user.email || "";

    // 3. 签发包含 access_token 的 HMAC 签名 Cookie
    const cookie = await signVisitor({
      login: user.login,
      name: user.name || user.login,
      avatar: user.avatar_url || "",
      email: primaryEmail,
      provider: "github",
      accessToken,
      tokenExpiresAt: 0, // GitHub token never expires
    });

    const res = NextResponse.redirect(new URL(from || "/", req.url));
    res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(VISITOR_COOKIE, cookie, {
      httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("[github callback] OAuth error:", err);
    return NextResponse.redirect(new URL("/login?error=oauth_fail", req.url));
  }
}
