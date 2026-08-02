export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { randomHex, OAUTH_STATE_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITHUB_CLIENT_ID!;
  if (!CLIENT_ID) {
    return NextResponse.redirect(new URL("/login?error=github_not_configured", req.url));
  }

  const from = req.nextUrl.searchParams.get("from") || "/";
  const state = randomHex(16);
  const redirectUri = `https://www.bfbrion.top/api/auth/github/callback`;

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri,
    scope: "read:user user:email read:org",
    state,
  });
  const authUrl = `https://github.com/login/oauth/authorize?${params.toString()}`;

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
