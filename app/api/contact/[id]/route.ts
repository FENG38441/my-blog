import { NextRequest, NextResponse } from "next/server";
import { getSession, isOwner } from "@/lib/auth";
import { deleteMessage } from "@/lib/messages";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
export const runtime = "edge";

export const dynamic = "force-dynamic";

const DELETE_MSG_RATE_STORE = "delete_msg_api";
const DELETE_MSG_MAX_REQUESTS = 10;
const DELETE_MSG_WINDOW_SECONDS = 60;

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    DELETE_MSG_RATE_STORE,
    clientIp,
    DELETE_MSG_MAX_REQUESTS,
    DELETE_MSG_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "操作过于频繁" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? DELETE_MSG_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const withReplies = req.nextUrl.searchParams.get("withReplies") !== "false";
  const ok = await deleteMessage(id, withReplies);
  if (!ok) {
    return NextResponse.json({ error: "留言不存在" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
