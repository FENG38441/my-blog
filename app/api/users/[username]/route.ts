import { NextRequest, NextResponse } from "next/server";
import { getOwnerUsernames } from "@/lib/auth";
import { getUserByUsername } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/users/[username] —— 公开用户资料（无需登录）
 * 返回 login / displayName / bio / avatar / isOwner。
 * isOwner 用于前端决定是否展示「发私信」按钮（仅站长主页展示）。
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const login = (username || "").trim();
  if (!login) {
    return NextResponse.json({ error: "MISSING_USERNAME" }, { status: 400 });
  }

  const isOwner = getOwnerUsernames().has(login);

  let row: Awaited<ReturnType<typeof getUserByUsername>> = null;
  try {
    row = await getUserByUsername(login);
  } catch {
    // D1 不可用时仅返回白名单身份
  }

  // 既不是注册用户也不是站长白名单 → 不存在
  if (!row && !isOwner) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({
    login,
    displayName: row?.display_name || login,
    bio: row?.bio || "",
    avatar: row?.avatar || "",
    gender: row?.gender || "",
    region: row?.region || "",
    isOwner,
  });
}
