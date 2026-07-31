/**
 * 滑动窗口限流器（Edge Runtime 兼容，基于全局 Map）
 *
 * Cloudflare Workers 的 isolate 在空闲后可能被回收，因此不是持久化存储。
 * 对于个人博客场景，这是「足够好」的轻量级方案，无需依赖外部 KV。
 */

interface WindowEntry {
  timestamps: number[];
}

const store = new Map<string, WindowEntry>();

/** 被动清理过期条目 */
function prune() {
  const now = Date.now();
  for (const [key, entry] of store) {
    entry.timestamps = entry.timestamps.filter((t) => now - t < 600_000);
    if (entry.timestamps.length === 0) store.delete(key);
  }
}

// Workers 中避免顶层 setInterval，改为每次请求时被动清理
let _lastPrune = 0;
function maybePrune() {
  const now = Date.now();
  if (now - _lastPrune > 60_000) {
    _lastPrune = now;
    prune();
  }
}

interface RateLimitConfig {
  /** 时间窗口（毫秒），默认 60 秒 */
  windowMs?: number;
  /** 窗口内最大请求数，默认 5 */
  max?: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

function extractIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  // Cloudflare 注入的真实客户端 IP
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf;
  return "unknown";
}

/**
 * 登录限流：按 IP + 固定 endpoint key 计数
 *
 * @param req   - 原始请求（用于提取 IP）
 * @param key   - 限流 key（如 "login"）
 * @param config - 窗口 & 上限
 */
export function checkRateLimit(
  req: Request,
  key: string,
  config: RateLimitConfig = {}
): RateLimitResult {
  const windowMs = config.windowMs ?? 60_000;
  const max = config.max ?? 5;
  const now = Date.now();

  maybePrune();

  const ip = extractIp(req);
  const bucketKey = `${key}:${ip}`;

  let entry = store.get(bucketKey);
  if (!entry) {
    entry = { timestamps: [] };
    store.set(bucketKey, entry);
  }

  // 淘汰窗口外的旧记录
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= max) {
    const oldest = entry.timestamps[0];
    const resetMs = oldest + windowMs - now;
    return { allowed: false, remaining: 0, resetMs };
  }

  entry.timestamps.push(now);
  return {
    allowed: true,
    remaining: max - entry.timestamps.length,
    resetMs: windowMs,
  };
}

/** 重置某个 key+ip 的计数（登录成功后调用） */
export function resetRateLimit(req: Request, key: string): void {
  const ip = extractIp(req);
  store.delete(`${key}:${ip}`);
}
