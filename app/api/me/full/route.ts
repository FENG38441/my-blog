import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserByUsername, ensureAccountTables } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/me/full —— 当前登录用户完整信息
 * 密码账号返回 users 表资料；OAuth 用户降级返回会话基础信息。
 */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  if (v.provider === "password") {
    try {
      await ensureAccountTables();
      const row = await getUserByUsername(v.login);
      if (row) {
        return NextResponse.json({
          provider: "password",
          login: row.username,
          displayName: row.display_name,
          bio: row.bio ?? "",
          createdAt: row.created_at,
          avatar: "",
          email: "",
          creator: session.creator,
        });
      }
    } catch {
      // D1 不可用时降级为会话信息
    }
  }

  // OAuth 用户（或 D1 异常降级）：仅返回会话中已有的信息
  return NextResponse.json({
    provider: v.provider || "oauth",
    login: v.login,
    displayName: v.name || v.login,
    bio: "",
    createdAt: "",
    avatar: v.avatar || "",
    email: v.email || "",
    creator: session.creator,
  });
}
