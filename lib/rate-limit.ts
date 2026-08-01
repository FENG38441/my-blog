/**
 * 轻量级内存速率限制器
 * 适用于 Cloudflare Workers / Edge Runtime
 * 注意：这是 per-instance 的限制，多实例部署下不是全局严格限制
 * 如需严格全局限制，请使用 Cloudflare Rate Limiting 或 KV 存储
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const stores = new Map<string, Map<string, RateLimitEntry>>();

function getStore(storeName: string): Map<string, RateLimitEntry> {
  let store = stores.get(storeName);
  if (!store) {
    store = new Map();
    stores.set(storeName, store);
  }
  return store;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
}

/**
 * 检查请求是否在速率限制内
 * @param storeName 存储名称（用于不同端点的隔离）
 * @param key 限制键（通常是 IP 地址或用户 ID）
 * @param maxRequests 时间窗口内允许的最大请求数
 * @param windowSec 时间窗口（秒）
 */
export function checkRateLimit(
  storeName: string,
  key: string,
  maxRequests: number,
  windowSec: number
): RateLimitResult {
  const store = getStore(storeName);
  const now = Date.now();
  const windowMs = windowSec * 1000;

  // 清理过期条目
  if (store.size > 1000) {
    for (const [k, v] of store) {
      if (v.resetAt <= now) store.delete(k);
    }
  }

  let entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    entry = { count: 1, resetAt: now + windowMs };
    store.set(key, entry);
    return { allowed: true, remaining: maxRequests - 1, resetAt: entry.resetAt };
  }

  entry.count++;

  if (entry.count > maxRequests) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      retryAfter,
    };
  }

  return {
    allowed: true,
    remaining: maxRequests - entry.count,
    resetAt: entry.resetAt,
  };
}

/**
 * 从请求中提取客户端 IP
 */
export function getClientIp(req: Request): string {
  // Cloudflare 会设置 cf-connecting-ip 头
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;

  // 备用：X-Forwarded-For
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return "127.0.0.1";
}
