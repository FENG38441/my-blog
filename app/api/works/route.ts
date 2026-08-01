export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { saveUserWorkAsync } from "@/lib/data";
import { slugify } from "@/lib/slug";
import { workSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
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
      coverImage: data.coverImage || `https://picsum.photos/seed/${id}/600/338`,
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
      coverImage: data.coverImage || `https://picsum.photos/seed/${id}/600/338`,
      category: "文章",
      subCategory: "",
      date: data.date,
      content: data.content,
    });
  }

  return NextResponse.json({ ok: true, id });
}
