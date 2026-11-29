import { NextRequest, NextResponse } from "next/server";
import { getWorksByOwnerAsync } from "@/lib/data";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * GET /api/users/[username]/works —— 某用户已发布作品列表（按发布时间倒序）
 * 供个人主页内容回流使用，未登录也可访问。
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const owner = (username || "").trim();
  if (!owner) {
    return NextResponse.json({ error: "MISSING_USERNAME" }, { status: 400 });
  }
  const works = await getWorksByOwnerAsync(owner);
  return NextResponse.json({ owner, works });
}
