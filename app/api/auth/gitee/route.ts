export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { randomHex, OAUTH_STATE_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITEE_CLIENT_ID!;
  if (!CLIENT_ID) {
    return NextResponse.redirect(new URL("/login?error=gitee_not_configured", req.url));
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
