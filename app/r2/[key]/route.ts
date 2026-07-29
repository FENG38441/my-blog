export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getFile } from "@/lib/storage";

/**
 * 代理读取 R2 / 本地 uploads 目录里的文件。
 * 之所以不直接公开 R2 域名（如 pub-xxx.r2.dev），是为了保持站内 URL 一致性，
 * 同时避免把 R2 公网域名暴露给视频播放器（封面、正文图也统一走这个路径）。
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { key: string } }
) {
  const key = Array.isArray(params.key) ? params.key.join("/") : params.key;
  if (!key) return NextResponse.json({ error: "not found" }, { status: 404 });

  const file = await getFile(decodeURIComponent(key));
  if (!file) return NextResponse.json({ error: "not found" }, { status: 404 });

  // 简单的 Range 支持（视频拖动进度条）
  const range = req.headers.get("range");
  if (range && typeof file.size === "number") {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (m) {
      const start = parseInt(m[1] || "0", 10) || 0;
      const end = m[2] ? parseInt(m[2], 10) : file.size - 1;
      const safeEnd = Math.min(end, file.size - 1);
      const length = safeEnd - start + 1;
      // Range 模式仅支持 Buffer（本地），R2 stream 的话直接走完整 body
      if (
        globalThis.Buffer &&
        file.body instanceof globalThis.Buffer
      ) {
        const slice = new Uint8Array(
          (file.body as Buffer).subarray(start, safeEnd + 1)
        );
        return new NextResponse(slice, {
          status: 206,
          headers: {
            "Content-Type": file.contentType,
            "Content-Length": String(length),
            "Content-Range": `bytes ${start}-${safeEnd}/${file.size}`,
            "Accept-Ranges": "bytes",
          },
        });
      }
    }
  }

  const body =
    globalThis.Buffer && file.body instanceof globalThis.Buffer
      ? new Uint8Array(file.body as Buffer)
      : (file.body as BodyInit);
  return new NextResponse(body, {
    headers: {
      "Content-Type": file.contentType,
      ...(typeof file.size === "number"
        ? { "Content-Length": String(file.size) }
        : {}),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
