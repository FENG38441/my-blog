import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/me/full —— 当前登录用户信息（纯 OAuth 会话 Cookie，不查 D1）
 * 秒返回，不被 D1 冷启动/延迟阻塞。bio/gender/region 等增强字段为可选，
 * 以后如需再单独加轻量 API 查询。
 */
export async function GET(req: Request) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  return NextResponse.json({
    provider: v.provider || "oauth",
    login: v.login,
    displayName: v.name || v.login,
    bio: "",
    gender: "",
    region: "",
    createdAt: "",
    avatar: v.avatar || "",
    email: v.email || "",
    creator: session.creator,
  }, { headers: { "Cache-Control": "no-store" } });
}
