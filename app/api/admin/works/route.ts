import { NextRequest, NextResponse } from "next/server";
import { getSession, OWNER_UID } from "@/lib/auth";
import { getAllWorksAsync } from "@/lib/data";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { resolveAdminSession } from "@/lib/security";
export const runtime = "edge";

const ADMIN_RATE_STORE = "admin_api";
const ADMIN_MAX_REQUESTS = 30;
const ADMIN_WINDOW_SECONDS = 60;

export async function GET(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(ADMIN_RATE_STORE, clientIp, ADMIN_MAX_REQUESTS, ADMIN_WINDOW_SECONDS);

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? ADMIN_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  // OAuth + MFA 双层校验：未通过二次验证的后台会话一律 401
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    if (guard.status === 403) {
      return NextResponse.json({ error: "无权限访问" }, { status: 403 });
    }
    return NextResponse.json({ code: "mfa_required" }, { status: 401 });
  }

  const { status, type } = Object.fromEntries(req.nextUrl.searchParams.entries());
  const works = await getAllWorksAsync({ status, type });

  return NextResponse.json({
    owner_uid: OWNER_UID,
    works,
  });
}
