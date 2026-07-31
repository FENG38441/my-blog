export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { randomHex, OAUTH_STATE_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const CLIENT_ID = process.env.GITEE_CLIENT_ID || "565066cd1a4eec90253bf94103fc53e710e1875a9d893bf7694d65a63a376490";
  if (!CLIENT_ID) {
    return NextResponse.redirect(new URL("/login?error=gitee_not_configured", req.url));
  }

  const from = req.nextUrl.searchParams.get("from") || "/";
  const state = randomHex(16);
  const redirectUri = `${req.nextUrl.origin}/api/auth/gitee/callback`;

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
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
