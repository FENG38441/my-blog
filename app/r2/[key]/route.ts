import { NextRequest, NextResponse } from "next/server";
import { getFile } from "@/lib/storage";
export const runtime = "edge";

/**
 * 从 ReadableStream 中读取指定范围的字节（用于 R2 的 Range 请求支持）
 */
async function sliceReadableStream(
  stream: ReadableStream<Uint8Array>,
  start: number,
  end: number
): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let bytesRead = 0;
  const targetLength = end - start + 1;

  // 先跳过 start 之前的字节
  if (start > 0) {
    let skipRemaining = start;
    while (skipRemaining > 0) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.length <= skipRemaining) {
        skipRemaining -= value.length;
      } else {
        // 这个块的后半部分是我们需要的开头
        const needed = value.subarray(skipRemaining);
        chunks.push(needed);
        bytesRead += needed.length;
        skipRemaining = 0;
      }
    }
  }

  // 读取到 end 位置
  while (bytesRead < targetLength) {
    const { done, value } = await reader.read();
    if (done) break;
    const remaining = targetLength - bytesRead;
    if (value.length <= remaining) {
      chunks.push(value);
      bytesRead += value.length;
    } else {
      chunks.push(value.subarray(0, remaining));
      bytesRead += remaining;
    }
  }

  // 合并 chunks
  const result = new Uint8Array(bytesRead);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

/**
 * 代理读取 R2 / 本地 uploads 目录里的文件。
 * 完整支持 HTTP Range 请求（视频拖动进度条），返回 206 Partial Content。
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key: rawKey } = await params;
  const key = Array.isArray(rawKey) ? rawKey.join("/") : rawKey;
  if (!key) return NextResponse.json({ error: "not found" }, { status: 404 });

  const decodedKey = decodeURIComponent(key);

  // 瘦身孪生：历史引用固定为 /r2/<uuid>.png，R2 中若已存在同名 .webp 瘦身版
  // （约 -80% 体积）则直接返回；找不到孪生或非 png 再回落原图，原 PNG 不动。
  let file = /\.png$/i.test(decodedKey)
    ? await getFile(decodedKey.replace(/\.png$/i, ".webp"))
    : null;
  if (!file) file = await getFile(decodedKey);
  if (!file) return NextResponse.json({ error: "not found" }, { status: 404 });

  const isVideo = file.contentType?.startsWith("video/");
  const isImage = file.contentType?.startsWith("image/");

  // 基础缓存头：静态资源长缓存，视频稍短避免磁盘占用
  const cacheControl = isVideo
    ? "public, max-age=604800, stale-while-revalidate=86400" // 7天 + 1天swr
    : isImage
      ? "public, max-age=31536000, immutable"
      : "public, max-age=86400";

  // SVG 可内嵌 <script>（XSS 载体）：强制下载而非内联渲染
  const isSvg = file.contentType === "image/svg+xml";

  const commonHeaders: Record<string, string> = {
    "Content-Type": file.contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": cacheControl,
    ...(isSvg ? { "Content-Disposition": "attachment" } : {}),
    ...(typeof file.size === "number"
      ? { "Content-Length": String(file.size) }
      : {}),
  };

  // Range 请求处理（视频拖动进度条核心）
  const range = req.headers.get("range");
  if (range && typeof file.size === "number" && file.size > 0) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (m) {
      const start = parseInt(m[1] || "0", 10) || 0;
      const endRaw = m[2] ? parseInt(m[2], 10) : NaN;
      const end = Number.isFinite(endRaw)
        ? Math.min(endRaw as number, file.size - 1)
        : file.size - 1;

      // 无效范围
      if (start > end || start >= file.size) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            ...commonHeaders,
            "Content-Range": `bytes */${file.size}`,
          },
        });
      }

      const length = end - start + 1;
      let sliceBody: Uint8Array | null = null;

      // 本地 Buffer 模式
      if (globalThis.Buffer && file.body instanceof globalThis.Buffer) {
        sliceBody = new Uint8Array(
          (file.body as Buffer).subarray(start, end + 1)
        );
      }
      // ReadableStream 模式（R2）
      else if (
        (file.body as ReadableStream).getReader !== undefined &&
        typeof (file.body as ReadableStream).getReader === "function"
      ) {
        sliceBody = await sliceReadableStream(
          file.body as ReadableStream<Uint8Array>,
          start,
          end
        );
      }

      if (sliceBody) {
        const rangeHeaders: Record<string, string> = {
          ...commonHeaders,
          "Content-Length": String(length),
          "Content-Range": `bytes ${start}-${end}/${file.size}`,
        };
        // 视频文件禁用强缓存避免 Range 问题
        if (isVideo) {
          rangeHeaders["Cache-Control"] =
            "public, max-age=3600, stale-while-revalidate=86400";
        }
        // 复制到纯 ArrayBuffer，兼容 Edge Runtime 严格的 BodyInit 类型检查
        const safeBuf = new ArrayBuffer(sliceBody.byteLength);
        new Uint8Array(safeBuf).set(sliceBody as unknown as Uint8Array);
        return new NextResponse(safeBuf as BodyInit, {
          status: 206,
          headers: rangeHeaders,
        });
      }
    }
  }

  // 完整响应（非 Range）
  const body =
    globalThis.Buffer && file.body instanceof globalThis.Buffer
      ? new Uint8Array(file.body as Buffer)
      : (file.body as BodyInit);

  return new NextResponse(body, {
    headers: commonHeaders,
  });
}
