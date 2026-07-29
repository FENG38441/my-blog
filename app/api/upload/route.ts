export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { uploadFile } from "@/lib/storage";

const MAX_VIDEO = 300 * 1024 * 1024; // 300MB
const MAX_IMAGE = 20 * 1024 * 1024; // 20MB

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.creator) {
    return NextResponse.json({ error: "无权限：仅创作者可上传" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "未收到文件" }, { status: 400 });
  }

  const isVideo = file.type.startsWith("video/");
  const isImage = file.type.startsWith("image/");
  if (!isVideo && !isImage) {
    return NextResponse.json(
      { error: "仅支持视频或图片文件" },
      { status: 400 }
    );
  }

  try {
    const result = await uploadFile(file, {
      sizeMax: isVideo ? MAX_VIDEO : MAX_IMAGE,
    });
    return NextResponse.json({
      ok: true,
      url: result.url,
      key: result.key,
      storage: result.storage,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "FILE_TOO_LARGE") {
      return NextResponse.json(
        { error: `文件过大（${isVideo ? "视频最大 300MB" : "图片最大 20MB"}）` },
        { status: 400 }
      );
    }
    console.error("[upload]", e);
    return NextResponse.json({ error: "上传失败" }, { status: 500 });
  }
}
