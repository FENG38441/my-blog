import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { saveUserWorkAsync } from "@/lib/data";
import { slugify } from "@/lib/slug";
import { workSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit, requireOwner } from "@/lib/security";
export const runtime = "edge";

const PUBLISH_RATE_STORE = "publish_api";
const PUBLISH_MAX_REQUESTS = 10;
const PUBLISH_WINDOW_SECONDS = 300;

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    PUBLISH_RATE_STORE,
    clientIp,
    PUBLISH_MAX_REQUESTS,
    PUBLISH_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "发布过于频繁，请稍后再试" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? PUBLISH_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  // 发布为后台写操作：要求 OAuth 白名单创作者（后台二次验证已移除）
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可发布" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const parsed = workSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join("；") },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const id = `u-${Date.now().toString(36)}`;

  if (data.type === "video") {
    // 至少填一个视频源：视频链接 / B站链接 / YouTube 链接
    if (!data.videoUrl && !data.bilibiliUrl && !data.youtubeUrl) {
      return NextResponse.json(
        { error: "视频平台嵌入至少填一个（视频链接 / B站链接 / YouTube 链接）" },
        { status: 400 }
      );
    }
    await saveUserWorkAsync({
      type: "video",
      id,
      title: data.title,
      description: data.description,
      coverImage: data.coverImage || `https://picsum.photos/seed/${id}/600/338`,
      videoUrl: data.videoUrl,
      bilibiliUrl: data.bilibiliUrl,
      youtubeUrl: data.youtubeUrl,
      duration: data.duration,
      date: data.date,
      category: data.category,
      subCategory: data.subCategory,
      owner: guard.login,
    });
  } else {
    const slug = slugify(data.title);
    await saveUserWorkAsync({
      type: "article",
      id,
      slug,
      title: data.title,
      description: data.description,
      coverImage: data.coverImage || `https://picsum.photos/seed/${id}/600/338`,
      category: "文章",
      subCategory: "",
      date: data.date,
      content: data.content,
      owner: guard.login,
    });
  }

  // 审计：作品发布
  await logAudit(req, "work_create", {
    actor: guard.login,
    target: id,
    detail: data.type,
  });
  return NextResponse.json({ ok: true, id });
}
