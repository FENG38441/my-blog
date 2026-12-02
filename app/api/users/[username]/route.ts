import { NextRequest, NextResponse } from "next/server";
import { getOwnerUsernames } from "@/lib/auth";
import { getUserByUsername } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/users/[username] —— 公开用户资料（无需登录）
 * 同时接受 username（技术标识）和 display_name（显示名，如「精神小伙」）查询。
 * 返回 login / displayName / bio / avatar / isOwner。
 * isOwner 用于前端决定是否展示「发私信」按钮（仅站长主页展示）。
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const query = (username || "").trim();
  if (!query) {
    return NextResponse.json({ error: "MISSING_USERNAME" }, { status: 400 });
  }

  const ownerUsernames = getOwnerUsernames();
  // 站长白名单：既匹配 login 也匹配显示名（如 dataspac 白名单 + 「精神小伙」显示名）
  const isOwner = ownerUsernames.has(query) || getOwnerDisplayNames().has(query);

  let row: Awaited<ReturnType<typeof getUserByUsername>> = null;

  // 1) 先按 username 技术标识查
  try {
    row = await getUserByUsername(query);
  } catch {
    // D1 不可用时仅返回白名单身份
  }

  // 2) 没命中 → 按 display_name 查一次（D1 环境）
  if (!row && !isOwner) {
    try {
      const { storage } = await import("@/lib/db");
      if (storage.useD1) {
        const rows = (
          await storage.db!
            .prepare(
              "SELECT username, display_name, bio, avatar, gender, region FROM users WHERE display_name = ?1"
            )
            .bind(query)
            .all<any>()
        ).results;
        row = rows[0] ?? null;
      }
    } catch {
      // ignore
    }
  }

  // 站长白名单 display_name 命中 → 尝试查真实 users 表
  if (!row && isOwner) {
    try {
      const { storage } = await import("@/lib/db");
      if (storage.useD1) {
        // 遍历全部 owner login，找第一个在 users 表里存在的
        const owners = Array.from(ownerUsernames);
        const placeholders = owners.map((_, i) => `LOWER(?${i + 1})`).join(",");
        const rows = (
          await storage.db!
            .prepare(
              `SELECT username, display_name, bio, avatar, gender, region FROM users WHERE LOWER(username) IN (${placeholders}) LIMIT 1`
            )
            .bind(...owners.map((o) => o.toLowerCase()))
            .all<any>()
        ).results;
        const real = rows[0];
        if (real) {
          return NextResponse.json({
            login: real.username,
            displayName: real.display_name || query,
            bio: real.bio || "",
            avatar: real.avatar || "",
            gender: real.gender || "",
            region: real.region || "",
            isOwner: true,
          });
        }
      }
    } catch {
      // ignore — 回退到虚拟资料
    }

    return NextResponse.json({
      login: Array.from(ownerUsernames)[0] || "owner",
      displayName: query,
      bio: "",
      avatar: "",
      gender: "",
      region: "",
      isOwner: true,
    });
  }

  // 既不是注册用户也不是站长白名单 → 不存在
  if (!row) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({
    login: row.username,
    displayName: row.display_name || row.username,
    bio: row.bio || "",
    avatar: row.avatar || "",
    gender: row.gender || "",
    region: row.region || "",
    isOwner,
  });
}

/** 站长显示名白名单（独立于 login 白名单） */
function getOwnerDisplayNames(): Set<string> {
  // 与 getOwnerUsernames 配套 —— 站长的 display_name 也能命中公共主页
  return new Set(["精神小伙"]);
}
