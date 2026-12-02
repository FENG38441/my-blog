import { NextRequest, NextResponse } from "next/server";
import { getWorksByOwnerAsync } from "@/lib/data";
import { getOwnerUsernames } from "@/lib/auth";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** 站长显示名白名单 —— 与 users 主路由保持同步 */
const OWNER_DISPLAY_NAMES = new Set(["精神小伙"]);

/**
 * GET /api/users/[username]/works —— 某用户已发布作品列表（按发布时间倒序）
 * 未登录也可访问。
 * 同时接受 username（技术标识）和 display_name（如「精神小伙」）查询。
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  let owner = (username || "").trim();
  if (!owner) {
    return NextResponse.json({ error: "MISSING_USERNAME" }, { status: 400 });
  }

  // 站长显示名 → 翻译成 works 表实际存储的 owner_id（硬编码 "creator"）
  // 注意：users 表 username 是 Gitee UID，works 表 owner_id 是 "creator"，两者不一致
  if (OWNER_DISPLAY_NAMES.has(owner) || getOwnerUsernames().has(owner)) {
    owner = "creator";
  }

  const works = await getWorksByOwnerAsync(owner);
  return NextResponse.json({ owner, works });
}
