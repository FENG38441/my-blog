export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { saveUserWork, type Video, type Article } from "@/lib/data";
import { slugify } from "@/lib/slug";

const REQUIRED_VIDEO = ["title", "videoUrl", "date"] as const;

const REQUIRED_ARTICLE = [
  "title",
  "content",
  "date",
] as const;

// 封面图可选：发布时无需上传，默认占位图，发布后可在管理页设置/更换
const PLACEHOLDER = (id: string) =>
  `https://picsum.photos/seed/${id}/600/338`;

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.creator) {
    return NextResponse.json({ error: "无权限：仅创作者可发布" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const type = body.type;
  if (type !== "video" && type !== "article") {
    return NextResponse.json({ error: "类型不正确" }, { status: 400 });
  }

  const missing = (type === "video" ? REQUIRED_VIDEO : REQUIRED_ARTICLE).filter(
    (k) => !body[k]
  );
  if (missing.length > 0) {
    return NextResponse.json(
      { error: `缺少字段：${missing.join(", ")}` },
      { status: 400 }
    );
  }

  const id = `u-${Date.now().toString(36)}`;

  if (type === "video") {
    saveUserWork("video", {
      id,
      title: String(body.title),
      description: String(body.description || ""),
      coverImage: String(body.coverImage || PLACEHOLDER(id)),
      videoUrl: String(body.videoUrl),
      duration: String(body.duration || ""),
      date: String(body.date),
      category: String(body.category || "视频"),
      subCategory: String(body.subCategory || ""),
    } as Video);
  } else {
    const slug = slugify(String(body.title));
    saveUserWork("article", {
      id,
      slug,
      title: String(body.title),
      coverImage: String(body.coverImage || PLACEHOLDER(id)),
      date: String(body.date),
      content: String(body.content),
    } as Article);
  }

  return NextResponse.json({ ok: true, id });
}
