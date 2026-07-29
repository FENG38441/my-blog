export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { toggleLike, getLikeInfo } from "@/lib/engagement";

function likeIdentity(session: Awaited<ReturnType<typeof getSession>>): string | undefined {
  if (session.visitor) return session.visitor.login;
  if (session.creator) return "creator"; // 创作者也可点赞，以固定标识记录
  return undefined;
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  const info = getLikeInfo(params.id, likeIdentity(session));
  return NextResponse.json(info);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  const identity = likeIdentity(session);
  if (!identity) {
    return NextResponse.json({ error: "请先登录后再点赞" }, { status: 401 });
  }
  const info = toggleLike(params.id, identity);
  return NextResponse.json(info);
}
