import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { uploadFile } from "@/lib/storage";
import { verifyMagicBytes } from "@/lib/file-check";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "edge";

const MAX_AVATAR = 5 * 1024 * 1024; // 5MB
const STORE = "avatar_upload_api";
const MAX = 10;
const WINDOW = 60;

/**
 * POST /api/me/avatar —— 上传头像（仅图片，任意登录用户可用）
 * 复用 R2/本地存储抽象，与后台 /api/upload 解耦，不向普通用户开放视频上传。
 */
export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(STORE, clientIp, MAX, WINDOW);
  if (!rateResult.allowed) {
    return NextResponse.json({ error: "上传过于频繁，请稍后再试" }, { status: 429 });
  }

  const session = await getSession(req);
  if (!session.visitor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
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
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "仅支持图片文件" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const header = bytes.slice(0, 16);
  if (!verifyMagicBytes(header, file.type)) {
    return NextResponse.json({ error: "文件内容与声明类型不匹配，已拒绝" }, { status: 400 });
  }

  try {
    const result = await uploadFile(bytes, file.name, file.type, { sizeMax: MAX_AVATAR });
    return NextResponse.json({
      ok: true,
      url: result.url,
      key: result.key,
      storage: result.storage,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "FILE_TOO_LARGE") {
      return NextResponse.json({ error: "文件过大（头像最大 5MB）" }, { status: 400 });
    }
    console.error("[avatar-upload]", e);
    return NextResponse.json({ error: "上传失败" }, { status: 500 });
  }
}
