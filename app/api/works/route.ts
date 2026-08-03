export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { saveUserWorkAsync } from "@/lib/data";
import { slugify } from "@/lib/slug";
import { workSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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
  if (!session.creator) {
    return NextResponse.json({ error: "无权限：仅创作者可发布" }, { status: 401 });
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
    await saveUserWorkAsync("video", {
      id,
      title: data.title,
      description: data.description,
      // 使用本地占位封面，避免 picsum 外链导致风控
      coverImage: data.coverImage || "/images/cover-video.svg",
      videoUrl: data.videoUrl,
      duration: data.duration,
      date: data.date,
      category: data.category,
      subCategory: data.subCategory,
    });
  } else {
    const slug = slugify(data.title);
    await saveUserWorkAsync("article", {
      id,
      slug,
      title: data.title,
      coverImage: data.coverImage || "/images/cover-article.svg",
      category: "文章",
      subCategory: "",
      date: data.date,
      content: data.content,
    });
  }

  return NextResponse.json({ ok: true, id });
}
