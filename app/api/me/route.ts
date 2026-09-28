import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
export const runtime = "edge";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  // 仅返回 UI 需要的信息，不泄露 accessToken
  return NextResponse.json({
    creator: session.creator,
    visitor: session.visitor
      ? {
          login: session.visitor.login,
          name: session.visitor.name,
          avatar: session.visitor.avatar,
          email: session.visitor.email,
          provider: session.visitor.provider,
        }
      : null,
  }, { headers: { "Cache-Control": "no-store" } });
}
