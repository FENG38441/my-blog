import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { updateUserWorkAsync, deleteUserWorkAsync } from "@/lib/data";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit, resolveAdminSession } from "@/lib/security";
export const runtime = "edge";

const ADMIN_WRITE_RATE_STORE = "admin_write_api";
const ADMIN_WRITE_MAX_REQUESTS = 10;
const ADMIN_WRITE_WINDOW_SECONDS = 60;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    ADMIN_WRITE_RATE_STORE,
    clientIp,
    ADMIN_WRITE_MAX_REQUESTS,
    ADMIN_WRITE_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? ADMIN_WRITE_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    if (guard.status === 403) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    return NextResponse.json({ code: "mfa_required" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const allowedKeys = [
    "title", "description", "coverImage", "videoUrl", "duration",
    "content", "category", "subCategory", "date", "status", "tags",
  ];
  const partial: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (key in body) partial[key] = body[key];
  }

  partial.owner = "creator";

  const ok = await updateUserWorkAsync(id, partial);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });

  // 审计：记录更新操作与变更字段
  await logAudit(req, "work_update", {
    actor: guard.adminSession.login,
    target: id,
    detail: Object.keys(partial).filter((k) => k !== "owner").join(","),
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    ADMIN_WRITE_RATE_STORE,
    clientIp,
    ADMIN_WRITE_MAX_REQUESTS,
    ADMIN_WRITE_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? ADMIN_WRITE_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    if (guard.status === 403) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    return NextResponse.json({ code: "mfa_required" }, { status: 401 });
  }

  const ok = await deleteUserWorkAsync(id);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });

  // 审计：高危删除操作
  await logAudit(req, "work_delete", {
    actor: guard.adminSession.login,
    target: id,
  });
  return NextResponse.json({ ok: true });
}
