import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getFollowInfoAsync, getFollowersListAsync } from "@/lib/engagement";
export const runtime = "edge";

export const dynamic = "force-dynamic";

/** 关注者公开列表（最新在前）+ 总数 + 当前用户是否已关注，头像墙展示用 */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const [followers, info] = await Promise.all([
    getFollowersListAsync(24),
    getFollowInfoAsync(session.visitor?.login),
  ]);
  return NextResponse.json({
    count: info.count,
    following: info.following,
    followers,
  });
}
