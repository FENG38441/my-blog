import { NextRequest, NextResponse } from "next/server";
import { getSession, OWNER_UID } from "@/lib/auth";
import { getAllWorksAsync, saveUserWorkAsync } from "@/lib/data";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit, requireOwner } from "@/lib/security";
// Cloudflare Pages 仅支持 Edge Runtime；数据走 D1（生产）或静态 JSON 快照（本地 dev）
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
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限访问" }, { status: 403 });
  }

  const { status, type } = Object.fromEntries(req.nextUrl.searchParams.entries());
  const works = await getAllWorksAsync({ status, type });

  return NextResponse.json({
    owner_uid: OWNER_UID,
    works,
  });
}

// 新建作品
export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit("admin_write_api", clientIp, 10, 60);
  if (!rateResult.allowed) {
    return NextResponse.json({ error: "请求过于频繁" }, { status: 429 });
  }

  const session = await getSession(req);
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  // 必填字段校验
  const type = body.type as string;
  const title = body.title as string;
  if (!type || !["video", "article"].includes(type)) {
    return NextResponse.json({ error: "type 必须是 video 或 article" }, { status: 400 });
  }
  if (!title || typeof title !== "string" || title.trim() === "") {
    return NextResponse.json({ error: "title 必填" }, { status: 400 });
  }

  // 允许写入的字段白名单
  const allowedKeys = [
    "title", "description", "coverImage", "videoUrl", "duration",
    "content", "category", "subCategory", "tags",
    "bilibiliUrl", "youtubeUrl", "aspectRatio", "bilibiliAid", "bilibiliCid",
    "slug", "status",
  ];
  const work: Record<string, unknown> = { type, title: title.trim() };
  for (const key of allowedKeys) {
    if (key in body) work[key] = body[key];
  }

  // 默认值
  if (!work.status) work.status = "published";
  // 站长作品统一用 "creator" 作为 owner_id（与公共主页查询保持一致）
  work.owner = "creator";

  const id = await saveUserWorkAsync(work);
  if (!id) {
    return NextResponse.json({ error: "保存失败" }, { status: 500 });
  }

  await logAudit(req, "work_create", {
    actor: guard.login,
    target: id,
    detail: `type=${type},title=${title}`,
  });

  return NextResponse.json({ id, ok: true }, { status: 201 });
}
