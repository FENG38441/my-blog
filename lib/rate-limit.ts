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

/* ---------------- 认证接口限流（KV 全局 + 内存降级） ---------------- */

const CF_CTX_SYMBOL = Symbol.for("__cloudflare-context__");
const CF_PAGES_CTX_SYMBOL = Symbol.for("__cloudflare-request-context__");

type RateKvLike = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<unknown>;
};

function getRateKv(): RateKvLike | null {
  if (process.env.NEXT_PUBLIC_USE_CF_STORAGE !== "true") return null;
  try {
    const g = globalThis as typeof globalThis & {
      [CF_CTX_SYMBOL]?: { env?: Record<string, unknown> };
      [CF_PAGES_CTX_SYMBOL]?: { env?: Record<string, unknown> };
    };
    const env = g[CF_CTX_SYMBOL]?.env ?? g[CF_PAGES_CTX_SYMBOL]?.env;
    // 复用验证码 KV binding 做限流，无需新增绑定
    return (env?.EMAIL_VERIFY_CODES as RateKvLike) ?? null;
  } catch {
    return null;
  }
}

async function checkRateLimitKv(
  key: string,
  maxRequests: number,
  windowSec: number,
  kv: RateKvLike
): Promise<RateLimitResult> {
  const now = Date.now();
  const k = `rl:${key}`;
  let entry: RateLimitEntry | null = null;
  try {
    const raw = await kv.get(k);
    if (raw) entry = JSON.parse(raw) as RateLimitEntry;
  } catch {
    // KV 异常降级为放行，不阻断登录注册主流程
    return { allowed: true, remaining: maxRequests, resetAt: now };
  }

  if (!entry || entry.resetAt <= now) {
    entry = { count: 1, resetAt: now + windowSec * 1000 };
  } else {
    entry.count++;
  }

  try {
    await kv.put(k, JSON.stringify(entry), { expirationTtl: windowSec });
  } catch {
    return { allowed: true, remaining: maxRequests, resetAt: entry.resetAt };
  }

  if (entry.count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      retryAfter: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - entry.count),
    resetAt: entry.resetAt,
  };
}

export type AuthRateKind = "register" | "login" | "forgot" | "reset" | "verify";

/**
 * 邮箱相关接口的双维度限流：
 * - IP：注册 / 发信 / 重置 5 次每分钟，登录 10 次每分钟
 * - 邮箱：注册 / 发信 / 重置 3 次每 5 分钟，登录 5 次每 5 分钟
 * 生产走 KV（多实例共享），本地无绑定时退回内存版。
 */
export async function checkAuthRateLimit(
  kind: AuthRateKind,
  ip: string,
  email?: string
): Promise<RateLimitResult> {
  const kv = getRateKv();
  const ipMax = kind === "login" || kind === "verify" ? 10 : 5;
  const emailMax = kind === "login" ? 5 : 3;
  const checks: Array<{ key: string; max: number; windowSec: number }> = [
    { key: `${kind}:ip:${ip}`, max: ipMax, windowSec: 60 },
  ];
  if (email) {
    checks.push({
      key: `${kind}:email:${email.toLowerCase()}`,
      max: emailMax,
      windowSec: 300,
    });
  }

  let last: RateLimitResult = {
    allowed: true,
    remaining: ipMax,
    resetAt: Date.now() + 60_000,
  };
  for (const c of checks) {
    last = kv
      ? await checkRateLimitKv(c.key, c.max, c.windowSec, kv)
      : checkRateLimit(`auth_${kind}`, c.key, c.max, c.windowSec);
    if (!last.allowed) return last;
  }
  return last;
}

const LOCAL_USED_TOKENS = new Set<string>();

/**
 * 一次性消费 token（best-effort）：KV 存在时多实例共享，否则仅当前实例有效。
 * 用于密码重置链接，防止同一 token 在有效期内被重复使用。
 */
export async function consumeOneTimeToken(
  nonce: string,
  ttlSec: number
): Promise<boolean> {
  if (!nonce) return false;
  const kv = getRateKv();
  const key = `used_token:${nonce}`;
  if (kv) {
    try {
      if (await kv.get(key)) return false;
      await kv.put(key, "1", { expirationTtl: Math.max(60, ttlSec) });
      return true;
    } catch {
      return true; // KV 异常时放行，不阻断主流程
    }
  }
  if (LOCAL_USED_TOKENS.has(nonce)) return false;
  LOCAL_USED_TOKENS.add(nonce);
  return true;
}
