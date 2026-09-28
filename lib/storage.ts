/**
 * 对象存储抽象层（Cloudflare R2 优先，本地 public/uploads 回退）
 * -------------------------------------------------------------
 * - 生产（Pages Edge）：通过 globalThis 上 next-on-pages 设置的
 *   Symbol.for("__cloudflare-request-context__") 直接拿到请求上下文，
 *   再访问 env.UPLOADS R2 绑定。避免 eval("require") 在生产构建中模块解析失败。
 * - 本地 next dev：文件仍写 public/uploads，URL /uploads/:key
 */

/* ---------------- Cloudflare 请求上下文（Edge） ---------------- */

// Cloudflare 请求上下文在不同运行时下挂在 globalThis 的不同 symbol 上：
//   - __cloudflare-context__           → OpenNext（Cloudflare Workers，当前部署方式）
//   - __cloudflare-request-context__   → next-on-pages（Cloudflare Pages，历史方式）
// 两个都探测，保证迁移前后都能拿到 env 绑定。
const CF_CTX_SYMBOL = Symbol.for("__cloudflare-context__");
const CF_PAGES_CTX_SYMBOL = Symbol.for("__cloudflare-request-context__");

type CfRequestContext = {
  env?: Record<string, unknown>;
  cf?: unknown;
  ctx?: unknown;
};

function getCloudflareEnv(): Record<string, unknown> | null {
  if (process.env.NEXT_PUBLIC_USE_CF_STORAGE !== "true") return null;
  try {
    const g = globalThis as typeof globalThis & {
      [CF_CTX_SYMBOL]?: CfRequestContext;
      [CF_PAGES_CTX_SYMBOL]?: CfRequestContext;
    };
    const ctx = g[CF_CTX_SYMBOL] ?? g[CF_PAGES_CTX_SYMBOL];
    return (ctx?.env as Record<string, unknown>) ?? null;
  } catch {
    return null;
  }
}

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
    return eval("require")("fs");
    } catch {
      return null;
    }
  }
  return null;
}

type R2BucketLike = {
  put(
    key: string,
    value: Uint8Array | ArrayBuffer | ReadableStream | string | null,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array> | null;
    size: number;
    httpMetadata?: { contentType?: string | null };
  } | null>;
};

function tryGetR2(): R2BucketLike | null {
  const env = getCloudflareEnv();
  if (!env) return null;
  const bucket = env.UPLOADS as R2BucketLike | undefined;
  return bucket ?? null;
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
  // 防目录穿越：key 应为 UUID+扩展名，拒绝包含 ..、反斜杠或绝对路径前缀的输入
  if (!key || key.includes("..") || key.includes("\\") || key.startsWith("/")) {
    return null;
  }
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
