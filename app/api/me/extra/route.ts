import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserByUsername } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/me/extra —— 轻量增强资料（仅 D1 users 表字段）
 * profile 页面 second-stage 加载用，bio/gender/region 等字段
 */
export async function GET(req: Request) {
  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const row = await getUserByUsername(v.login);
    return NextResponse.json({
      bio: row?.bio || "",
      gender: row?.gender || "",
      region: row?.region || "",
      createdAt: row?.created_at || "",
      avatar: row?.avatar || "",
      displayName: row?.display_name || v.name || v.login,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      bio: "",
      gender: "",
      region: "",
      createdAt: "",
      avatar: "",
      displayName: v.name || v.login,
    });
  }
}
