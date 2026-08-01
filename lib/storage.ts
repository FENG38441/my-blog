/**
 * 对象存储抽象层（Cloudflare R2 优先，本地 public/uploads 回退）
 * -------------------------------------------------------------
 * - 生产：NEXT_PUBLIC_USE_CF_STORAGE === "true" 且有 UPLOADS R2 绑定：
 *   put 走 R2.put，get 走 R2.get，URL 统一用 /r2/:key 站内代理路径（避免跨域 / 公网域名配置）
 * - 本地 next dev：文件仍写 public/uploads，URL /uploads/:key
 *
 * 打包注意：R2 绑定通过运行时 require("@cloudflare/next-on-pages") 获取，
 * 使用 eval("require") 语法以阻止 webpack 在 Edge 路由 handler 中静态打包
 * 该依赖（防止 wrangler / miniflare 等 CLI 依赖被错误卷入）。
 */

/* ---------------- 路径工具（Edge 兼容） ---------------- */

function getFileExt(filename: string): string {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i);
}

function joinPath(...parts: string[]): string {
  return parts
    .map((p) => p.replace(/\\/g, "/"))
    .join("/")
    .replace(/\/+/g, "/");
}

/* ---------------- 懒加载 Node.js 模块 ---------------- */

function getNodeFS(): typeof import("fs") | null {
  if (typeof process !== "undefined" && process.versions?.node) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("fs");
    } catch {
      return null;
    }
  }
  return null;
}

type R2BucketLike = {
  put(
    key: string,
    value: Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array> | null;
    size: number;
    httpMetadata?: { contentType?: string | null };
  } | null>;
};

let _cachedR2: R2BucketLike | null | undefined = undefined;

function tryGetR2(): R2BucketLike | null {
  if (_cachedR2 !== undefined) return _cachedR2;
  if (process.env.NEXT_PUBLIC_USE_CF_STORAGE !== "true") {
    return (_cachedR2 = null);
  }
  try {
    // eval("require") 仅用于 @cloudflare/next-on-pages：
    // 阻止 webpack 将该 CLI 依赖打入 Edge 路由 handler
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rq = eval("require") as NodeRequire;
    const absPath = rq.resolve(
      "@cloudflare/next-on-pages/dist/api/index.js"
    );
    const mod = rq(absPath) as {
      getRequestContext?: () => { env?: { UPLOADS?: R2BucketLike } };
    };
    const ctx = mod.getRequestContext?.();
    const bucket = ctx?.env?.UPLOADS ?? null;
    return (_cachedR2 = bucket ?? null);
  } catch {
    return (_cachedR2 = null);
  }
}

const R2_PREFIX = "/r2/";
const LOCAL_PREFIX = "/uploads/";

export function getUploadPublicUrl(key: string, fromR2: boolean): string {
  return (fromR2 ? R2_PREFIX : LOCAL_PREFIX) + key;
}

export interface UploadResult {
  key: string;
  url: string;
  /** true = R2，false = 本地 */
  storage: "r2" | "local";
}

/**
 * 上传文件，返回可直接入库的 URL 路径。
 * @param data  文件二进制数据（Uint8Array）
 * @param filename  原始文件名（用于推断扩展名）
 * @param contentType  MIME 类型
 * @param limits.sizeMax 字节上限
 */
export async function uploadFile(
  data: Uint8Array,
  filename: string,
  contentType: string,
  limits: { sizeMax: number }
): Promise<UploadResult> {
  if (data.length > limits.sizeMax) {
    throw new Error("FILE_TOO_LARGE");
  }
  const ext = getFileExt(filename) || inferExtByType(contentType);
  const key = `${globalThis.crypto.randomUUID()}${ext}`;

  const r2 = tryGetR2();
  if (r2) {
    await r2.put(key, data, {
      httpMetadata: { contentType: contentType || "application/octet-stream" },
    });
    return { key, url: getUploadPublicUrl(key, true), storage: "r2" };
  }

  const fs = getNodeFS();
  if (!fs) throw new Error("File system not available");
  const dir = joinPath(process.cwd(), "public", "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(joinPath(dir, key), Buffer.from(data));
  return { key, url: getUploadPublicUrl(key, false), storage: "local" };
}

function inferExtByType(type: string): string {
  if (type.startsWith("video/")) return ".mp4";
  if (type.startsWith("image/")) return ".png";
  return ".bin";
}

/**
 * 根据 key 读取文件二进制（用于 /r2/:key 路由代理）。
 * 找不到返回 null。
 */
export async function getFile(key: string): Promise<{
  body: ReadableStream<Uint8Array> | Uint8Array | Buffer;
  contentType: string;
  size: number;
} | null> {
  const r2 = tryGetR2();
  if (r2) {
    const obj = await r2.get(key);
    if (!obj || !obj.body) return null;
    return {
      body: obj.body as unknown as ReadableStream<Uint8Array>,
      contentType: obj.httpMetadata?.contentType ?? "application/octet-stream",
      size: obj.size,
    };
  }
  const fs = getNodeFS();
  if (!fs) return null;
  const p = joinPath(process.cwd(), "public", "uploads", key);
  if (!fs.existsSync(p)) return null;
  const buf = fs.readFileSync(p);
  const ext = getFileExt(p).toLowerCase();
  const contentType =
    ext === ".mp4"
      ? "video/mp4"
      : ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".png"
      ? "image/png"
      : ext === ".webp"
      ? "image/webp"
      : ext === ".gif"
      ? "image/gif"
      : "application/octet-stream";
  return { body: buf, contentType, size: buf.length };
}

export const fileStorage = {
  get useR2() {
    return !!tryGetR2();
  },
};
