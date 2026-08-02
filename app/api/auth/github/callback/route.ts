export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { createVisitorCookie, VISITOR_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  // 读取 state Cookie
  const cookieHeader = req.headers.get("cookie") || "";
  const stateMatch = cookieHeader.match(
    /(?:^|; )oauth_state=([^;]+)/
  );
  const savedState = stateMatch ? decodeURIComponent(stateMatch[1]) : undefined;

  // 验证 state 防 CSRF
  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(
      new URL(`/login?error=oauth_state`, req.url)
    );
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(`/login?error=github_not_configured`, req.url)
    );
  }

  try {
    // 用 code 换取 access_token
    const tokenRes = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
        }),
      }
    );

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
    };

    if (!tokenData.access_token) {
      console.error("GitHub token error:", tokenData.error);
      return NextResponse.redirect(
        new URL(`/login?error=oauth_token`, req.url)
      );
    }

    // 获取用户信息
    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/json",
      },
    });

    const userData = (await userRes.json()) as {
      login?: string;
      name?: string;
      avatar_url?: string;
      email?: string;
    };

    if (!userData.login) {
      return NextResponse.redirect(
        new URL(`/login?error=oauth_user`, req.url)
      );
    }

    // 如果没有公开 email，从 /user/emails 获取
    let email = userData.email || "";
    if (!email) {
      try {
        const emailRes = await fetch("https://api.github.com/user/emails", {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            Accept: "application/json",
          },
        });
        const emails = (await emailRes.json()) as {
          email: string;
          primary: boolean;
        }[];
        const primary = emails.find((e) => e.primary);
        if (primary) email = primary.email;
      } catch {
        // 获取不到 email 也允许登录
      }
    }

    // 创建访客 Cookie
    const cookieValue = await createVisitorCookie({
      login: userData.login,
      name: userData.name || userData.login,
      avatar: userData.avatar_url || "",
      email,
      provider: "github",
    });

    const res = NextResponse.redirect(new URL("/", req.url));
    res.cookies.set(VISITOR_COOKIE, cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    // 清除 state Cookie
    res.cookies.delete("oauth_state");

    return res;
  } catch (err) {
    console.error("GitHub OAuth callback error:", err);
    return NextResponse.redirect(
      new URL(`/login?error=oauth_fail`, req.url)
    );
  }
}
