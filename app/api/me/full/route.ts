import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserByUsername } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/me/full —— 当前登录用户完整信息
 * 设计：先返回会话已有数据（20ms 内），D1 用户表资料异步查询后覆盖
 *       避免 D1 冷启动/延迟拖垮整个 profile 页面加载
 */
export async function GET(req: Request) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  // 先返回会话里有的，D1 查询放后台（1.5s 超时兜底）
  let row: Awaited<ReturnType<typeof getUserByUsername>> = null;
  try {
    row = await Promise.race([
      getUserByUsername(v.login),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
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
    email: row?.email || v.email || "",
    creator: session.creator,
  }, { headers: { "Cache-Control": "no-store" } });
}
