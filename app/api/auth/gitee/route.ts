export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { randomHex } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const clientId = process.env.GITEE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: "Gitee OAuth 未配置" },
      { status: 500 }
    );
  }

  const origin = req.nextUrl.origin;
  const redirectUri = `${origin}/api/auth/gitee/callback`;
  const state = randomHex(16);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "user_info emails",
    prompt: "consent",
    state,
  });

  const res = NextResponse.redirect(
    `https://gitee.com/oauth/authorize?${params.toString()}`
  );

  res.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });

  return res;
}
