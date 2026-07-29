export const runtime = "edge";

import { getRequestContext } from "@cloudflare/next-on-pages";
import { NextRequest, NextResponse } from "next/server";
import { randomHex, OAUTH_STATE_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const ctx = getRequestContext();
  const CLIENT_ID = ctx.env.GITHUB_CLIENT_ID || process.env.GITHUB_CLIENT_ID || "";
  const from = req.nextUrl.searchParams.get("from") || "/";
  if (!CLIENT_ID) {
    return NextResponse.redirect(
      new URL("/login?error=github_not_configured", req.url)
    );
  }

  const state = randomHex(16);
  const redirectUri = `${req.nextUrl.origin}/api/auth/github/callback`;
  const authUrl =
    `https://github.com/login/oauth/authorize` +
    `?client_id=${encodeURIComponent(CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=${encodeURIComponent("read:user")}` +
    `&state=${encodeURIComponent(state)}`;

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(OAUTH_STATE_COOKIE, `${state}::${from}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
  return res;
}
