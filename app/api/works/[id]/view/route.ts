import { NextRequest, NextResponse } from "next/server";
import { recordViewAsync, getWorkViewsAsync } from "@/lib/engagement";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
export const runtime = "edge";

export const dynamic = "force-dynamic";

const VIEW_RATE_STORE = "view_api";
const VIEW_MAX_REQUESTS = 30;
const VIEW_WINDOW_SECONDS = 60;

/** 浏览去重 cookie：同一访客 1 小时内对同一作品只计 1 次 */
function viewCookieName(workId: string) {
  return `viewed_${workId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    VIEW_RATE_STORE,
    clientIp,
    VIEW_MAX_REQUESTS,
    VIEW_WINDOW_SECONDS
  );
  if (!rateResult.allowed) {
    return NextResponse.json({ error: "请求过于频繁" }, { status: 429 });
  }

  // cookie 去重：1 小时内重复浏览不重复计数
  const name = viewCookieName(id);
  const cookies = req.headers.get("cookie") || "";
  const alreadyViewed = cookies
    .split(";")
    .some((c) => c.trim().startsWith(`${name}=`));

  if (alreadyViewed) {
    const views = await getWorkViewsAsync(id);
    return NextResponse.json({ counted: false, views });
  }

  const views = await recordViewAsync(id);
  const res = NextResponse.json({ counted: true, views });
  res.cookies.set(name, "1", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60, // 1 小时
    path: "/",
  });
  return res;
}
