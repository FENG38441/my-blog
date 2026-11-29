import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserByUsername } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/me/full —— 当前登录用户完整信息（OAuth 会话）
 * users 表资料优先（OAuth 登录时已 upsert），D1 不可用时回退会话数据
 */
export async function GET(req: Request) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let row: Awaited<ReturnType<typeof getUserByUsername>> = null;
  try {
    row = await getUserByUsername(v.login);
  } catch {
    // D1 不可用：回退会话数据
  }

  return NextResponse.json({
    provider: v.provider || "oauth",
    login: v.login,
    displayName: row?.display_name || v.name || v.login,
    bio: row?.bio || "",
    gender: row?.gender || "",
    region: row?.region || "",
    createdAt: row?.created_at || "",
    avatar: row?.avatar || v.avatar || "",
    email: v.email || "",
    creator: session.creator,
  }, { headers: { "Cache-Control": "no-store" } });
}
