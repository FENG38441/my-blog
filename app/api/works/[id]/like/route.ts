import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { toggleLikeAsync, getLikeInfoAsync } from "@/lib/engagement";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
export const runtime = "edge";

const LIKE_RATE_STORE = "like_api";
const LIKE_MAX_REQUESTS = 20;
const LIKE_WINDOW_SECONDS = 60;

function likeIdentity(session: Awaited<ReturnType<typeof getSession>>): string | undefined {
  if (session.visitor) return session.visitor.login;
  if (session.creator) return "creator";
  return undefined;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(req);
  const info = await getLikeInfoAsync(id, likeIdentity(session));
  return NextResponse.json(info);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    LIKE_RATE_STORE,
    clientIp,
    LIKE_MAX_REQUESTS,
    LIKE_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "操作过于频繁，请稍后再试" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? LIKE_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  const identity = likeIdentity(session);
  if (!identity) {
    return NextResponse.json({ error: "请先登录后再点赞" }, { status: 401 });
  }
  const info = await toggleLikeAsync(id, identity);
  return NextResponse.json(info);
}
