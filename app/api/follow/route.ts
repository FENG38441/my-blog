import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getFollowInfoAsync, toggleFollowAsync } from "@/lib/engagement";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
export const runtime = "edge";

export const dynamic = "force-dynamic";

const FOLLOW_RATE_STORE = "follow_api";
const FOLLOW_MAX_REQUESTS = 10;
const FOLLOW_WINDOW_SECONDS = 60;

function followIdentity(session: Awaited<ReturnType<typeof getSession>>) {
  if (session.visitor)
    return {
      login: session.visitor.login,
      name: session.visitor.name || session.visitor.login,
      avatar: session.visitor.avatar || "",
    };
  return null;
}

/** 获取关注者数量 + 当前用户是否已关注 */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const identity = followIdentity(session);
  const info = await getFollowInfoAsync(identity?.login);
  return NextResponse.json(info);
}

/** 关注 / 取消关注（需登录） */
export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    FOLLOW_RATE_STORE,
    clientIp,
    FOLLOW_MAX_REQUESTS,
    FOLLOW_WINDOW_SECONDS
  );
  if (!rateResult.allowed) {
    return NextResponse.json({ error: "操作过于频繁，请稍后再试" }, { status: 429 });
  }

  const session = await getSession(req);
  const identity = followIdentity(session);
  if (!identity) {
    return NextResponse.json({ error: "请先登录后再关注" }, { status: 401 });
  }
  const info = await toggleFollowAsync(identity.login, identity.name, identity.avatar);
  return NextResponse.json(info);
}
