import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { uploadFile } from "@/lib/storage";
import { verifyMagicBytes } from "@/lib/file-check";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit, resolveAdminSession } from "@/lib/security";
export const runtime = "edge";

const MAX_VIDEO = 300 * 1024 * 1024;
const MAX_IMAGE = 20 * 1024 * 1024;
const UPLOAD_RATE_STORE = "upload_api";
const UPLOAD_MAX_REQUESTS = 5;
const UPLOAD_WINDOW_SECONDS = 60;

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    UPLOAD_RATE_STORE,
    clientIp,
    UPLOAD_MAX_REQUESTS,
    UPLOAD_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "上传过于频繁，请稍后再试" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? UPLOAD_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  // 上传为后台写操作：要求 OAuth 创作者 + MFA 会话
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可上传", code: "mfa_required" }, { status: 401 });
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

  // ---------- 魔术字节二次校验（客户端 MIME 可伪造） ----------
  const bytes = new Uint8Array(await file.arrayBuffer());
  const header = bytes.slice(0, 16);
  const verifiedType = verifyMagicBytes(header, file.type);
  if (!verifiedType) {
    return NextResponse.json(
      { error: "文件内容与声明的类型不匹配，已拒绝" },
      { status: 400 }
    );
  }

  // 如果魔术字节检测出的实际类型与声明不同，以实际为准但不改变原 type
  // （例如声明 image/png 但实际是 image/jpeg → 拒绝）

  try {
    // 直接传入已读取的 bytes、文件名和类型，避免 Edge 运行时二次读取 File body 失败
    const result = await uploadFile(bytes, file.name, file.type, {
      sizeMax: isVideo ? MAX_VIDEO : MAX_IMAGE,
    });
    // 审计：素材上传（只记类型与大小，不记文件内容）
    await logAudit(req, "asset_upload", {
      actor: guard.adminSession.login,
      target: result.key,
      detail: `${file.type} ${(file.size / 1024).toFixed(0)}KB`,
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
