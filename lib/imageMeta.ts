/**
 * 文章正文图片尺寸探测（SSR 用）
 * -------------------------------------------------------------
 * 目的：正文 markdown 图片（/r2/<uuid>.png）在 SSR HTML 中注入
 * width/height，消除 PSI「图片元素没有明确的 width 和 height」诊断、
 * 预留宽高比避免布局偏移。
 *
 * 实现：站点没有存图片像素元数据，改为渲染时从 R2 按 Range 读文件头
 * 魔数解析尺寸（PNG 24 字节 / GIF 10 字节 / WebP 32 字节即可，
 * JPEG 需扫描 SOF 段再读 64KB）。结果按 URL 缓存在 isolate 内存，
 * 同一 isolate 内每张图最多探测一次；探测失败或非 /r2/ 图片原样输出。
 *
 * 与 /r2/[key] 路由保持一致的「瘦身孪生」回落顺序：png 先探测同名
 * .webp 孪生（实际被浏览器加载的文件），miss 再探测原图。
 */

export interface ImgDim {
  w: number;
  h: number;
}

/* ---------------- Cloudflare 请求上下文（与 lib/storage.ts 同款探测） ---------------- */

const CF_CTX_SYMBOL = Symbol.for("__cloudflare-context__");
const CF_PAGES_CTX_SYMBOL = Symbol.for("__cloudflare-request-context__");

type R2RangeBucket = {
  get(
    key: string,
    opts?: { range?: { offset: number; length: number } }
  ): Promise<{ body: ReadableStream<Uint8Array> | null; size: number } | null>;
};

function getR2(): R2RangeBucket | null {
  if (process.env.NEXT_PUBLIC_USE_CF_STORAGE !== "true") return null;
  try {
    const g = globalThis as typeof globalThis & {
      [CF_CTX_SYMBOL]?: { env?: Record<string, unknown> };
      [CF_PAGES_CTX_SYMBOL]?: { env?: Record<string, unknown> };
    };
    const ctx = g[CF_CTX_SYMBOL] ?? g[CF_PAGES_CTX_SYMBOL];
    return ((ctx?.env as Record<string, unknown> | undefined)?.UPLOADS as R2RangeBucket) ?? null;
  } catch {
    return null;
  }
}

/* ---------------- Range 读取 ---------------- */

async function readRange(key: string, length: number): Promise<Uint8Array | null> {
  const r2 = getR2();
  if (!r2) return null;
  const obj = await r2.get(key, { range: { offset: 0, length } });
  if (!obj?.body) return null;
  const reader = obj.body.getReader();
  const chunks: Uint8Array[] = [];
  let read = 0;
  while (read < length) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    read += value.length;
  }
  const out = new Uint8Array(read);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/* ---------------- 图片头解析 ---------------- */

function parseDim(buf: Uint8Array): ImgDim | null {
  // PNG：89 50 4E 47 | IHDR 宽高 BE u32 @16/@20
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { w: (buf[16] << 24) | (buf[17] << 16) | (buf[18] << 8) | buf[19], h: (buf[20] << 24) | (buf[21] << 16) | (buf[22] << 8) | buf[23] };
  }
  // GIF：GIF8；宽高 LE u16 @6/@8
  if (buf.length >= 10 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return { w: buf[6] | (buf[7] << 8), h: buf[8] | (buf[9] << 8) };
  }
  // WebP：RIFF....WEBP
  if (
    buf.length >= 30 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    const fourcc = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
    if (fourcc === "VP8X") {
      return { w: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)), h: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)) };
    }
    if (fourcc === "VP8 ") {
      return { w: ((buf[26] | (buf[27] << 8)) & 0x3fff), h: ((buf[28] | (buf[29] << 8)) & 0x3fff) };
    }
    if (fourcc === "VP8L" && buf[20] === 0x2f) {
      const bits = buf[21] | (buf[22] << 8) | (buf[23] << 16) | (buf[24] << 24);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  // JPEG：FF D8 开头，扫描 SOF 段（C0-CF，排除 C4/C8/CC）
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const m = buf[i + 1];
      if (m === 0xff) {
        i++;
        continue;
      }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = (buf[i + 2] << 8) | buf[i + 3];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { w: (buf[i + 7] << 8) | buf[i + 8], h: (buf[i + 5] << 8) | buf[i + 6] };
      }
      i += 2 + len;
    }
  }
  return null;
}

function isJpeg(buf: Uint8Array): boolean {
  return buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8;
}

async function probeR2(key: string): Promise<ImgDim | null> {
  // 防目录穿越（与 lib/storage.ts getFile 同款校验）
  if (!key || key.includes("..") || key.includes("\\") || key.startsWith("/")) return null;
  const head = await readRange(key, 32);
  if (!head) return null;
  const dim = parseDim(head);
  if (dim) return dim;
  // JPEG 的 SOF 段可能带较大 EXIF，需要读更大范围
  if (isJpeg(head)) {
    const bigger = await readRange(key, 65536);
    if (bigger) return parseDim(bigger);
  }
  return null;
}

/* ---------------- 缓存与批量入口 ---------------- */

const dimCache = new Map<string, ImgDim | null>();
const CACHE_MAX = 500;

function cacheSet(url: string, dim: ImgDim | null) {
  if (dimCache.size >= CACHE_MAX) dimCache.clear();
  dimCache.set(url, dim);
}

/** 从 markdown 中提取需要探测尺寸的 /r2/ 图片 URL（去重） */
export function extractMarkdownImageUrls(md: string): string[] {
  const out = new Set<string>();
  for (const m of md.matchAll(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)) {
    const url = m[1];
    if (url.startsWith("/r2/")) out.add(url);
  }
  return [...out];
}

/**
 * 批量探测图片尺寸，返回 { url: {w, h} }。
 * 仅处理 /r2/ 路径；探测失败或本地 dev（无 R2 绑定）不出现在结果中。
 */
export async function getImageDims(urls: string[]): Promise<Record<string, ImgDim>> {
  const out: Record<string, ImgDim> = {};
  const todo: string[] = [];
  for (const url of urls) {
    const cached = dimCache.get(url);
    if (cached) {
      out[url] = cached;
      continue;
    }
    if (!dimCache.has(url)) todo.push(url);
  }
  await Promise.all(
    todo.map(async (url) => {
      let dim: ImgDim | null = null;
      try {
        const key = decodeURIComponent(url.slice("/r2/".length));
        // 瘦身孪生：png 引用实际可能命中同名 .webp（与 /r2/[key] 路由回落顺序一致）
        if (/\.png$/i.test(key)) {
          dim = await probeR2(key.replace(/\.png$/i, ".webp"));
        }
        if (!dim) dim = await probeR2(key);
      } catch {
        dim = null;
      }
      cacheSet(url, dim);
      if (dim) out[url] = dim;
    })
  );
  return out;
}
