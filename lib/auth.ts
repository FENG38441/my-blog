/* ---------------- Web Crypto 工具 ---------------- */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** 生成随机 hex 字符串 */
export function randomHex(bytes: number = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

/* ---------------- 密钥管理 ---------------- */

/**
 * 获取 AUTH_SECRET 密钥
 * 生产环境必须通过环境变量/Cloudflare Secrets 设置，否则启动时直接报错
 * 开发环境允许使用安全的默认值（随机生成，每次启动不同，仅限本地开发）
 */
function getSecret(): string {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[FATAL] AUTH_SECRET 环境变量未设置或长度不足（需 >= 32 字符）。" +
      "请在 Cloudflare Dashboard 或 wrangler secret put 中配置。"
    );
  }

  // 开发环境回退：使用进程级随机值（每次重启失效，不会泄露到生产构建）
  const g = globalThis as unknown as Record<string, string>;
  if (!g.__authSecret) {
    g.__authSecret = randomHex(32);
  }
  return g.__authSecret;
}

/**
 * 会话纪元（epoch）：写入 Cookie 的 ep 字段并在验证时比对。
 * 需要一次性吊销全部会话（疑似泄露 / 强制重登）时，把 SESSION_EPOCH 调大即可，
 * 无需轮换 AUTH_SECRET。旧 Cookie（无 ep 字段）按 epoch 1 处理。
 */
function getSessionEpoch(): number {
  const n = Number(process.env.SESSION_EPOCH);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** 当前签名密钥与上一代密钥（轮换窗口：AUTH_SECRET_PREVIOUS 设置期间旧 Cookie 仍有效） */
function getSecrets(): { current: string; previous?: string } {
  const previousRaw = process.env.AUTH_SECRET_PREVIOUS;
  return {
    current: getSecret(),
    previous: previousRaw && previousRaw.length >= 32 ? previousRaw : undefined,
  };
}

/** 所有者唯一标识（硬编码） */
export const OWNER_UID = "creator";

/** 允许访问后台的 Gitee 用户名白名单
 *  从环境变量 ALLOWED_USERNAMES 读取，支持逗号分隔，例如：
 *  ALLOWED_USERNAMES=dataspac
 *  若未设置，则回退到默认值（开发环境兼容）
 */
export function getOwnerUsernames(): Set<string> {
  const raw = process.env.ALLOWED_USERNAMES?.trim();
  if (raw) {
    return new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }
  // 生产环境未设置 = 白名单为空（任何账号都无法进入后台），仅告警不回退硬编码账号
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[auth] ALLOWED_USERNAMES 未设置：创作者后台白名单为空，任何账号都无法进入后台"
    );
    return new Set();
  }
  // 回退默认值（仅本地开发使用）
  return new Set(["dataspac"]);
}

/** 访客会话 Cookie */
export const VISITOR_COOKIE = "myblog_visitor";
/** 旧版密码登录会话 Cookie（仅保留用于登出清理） */
export const SESSION_COOKIE = "myblog_session";

/** 会话有效期（秒）：创作者（白名单账号）24 小时，普通访客 7 天。
 *  创作者 Cookie 缩短有效期可缩小账号被盗用后的攻击窗口。 */
export function visitorMaxAgeSeconds(login: string): number {
  return getOwnerUsernames().has(login) ? 60 * 60 * 24 : 60 * 60 * 24 * 7;
}

export interface VisitorProfile {
  login: string;
  name?: string;
  avatar?: string;
  email?: string;
  provider?: string;
  /** 邮箱是否已验证；undefined = 存量会话 / OAuth，视为已验证 */
  verified?: boolean;
}

/**
 * 统一创作者判定：只有 OAuth（gitee / github）白名单身份才算站长。
 * 邮箱注册账号即使用户名撞上白名单（provider=email）也不能进入后台。
 */
export function isOwnerVisitor(visitor: VisitorProfile | null): boolean {
  if (!visitor) return false;
  if (visitor.provider !== "gitee" && visitor.provider !== "github") return false;
  return getOwnerUsernames().has(visitor.login);
}

export interface Session {
  creator: boolean;
  visitor: VisitorProfile | null;
}

/* ---------------- HMAC 与安全工具 ---------------- */

async function hmacSha256(key: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(key);
  const dataBytes = encoder.encode(data);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, dataBytes);
  return bytesToHex(new Uint8Array(sig));
}

/** 用 AUTH_SECRET 签名任意数据（邮箱验证 / 重置链接 token 复用） */
export async function signWithAuthSecret(data: string): Promise<string> {
  return hmacSha256(getSecret(), data);
}

/** 校验 AUTH_SECRET 签名，平滑兼容上一代密钥 */
export async function verifyAuthSignature(data: string, sig: string): Promise<boolean> {
  const { current, previous } = getSecrets();
  if (timingSafeEqual(sig, await hmacSha256(current, data))) return true;
  return previous !== undefined && timingSafeEqual(sig, await hmacSha256(previous, data));
}

/** 常量时间字符串比较，防时序攻击 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/* ---------------- base64url 编解码 ---------------- */

function toBase64Url(data: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(data);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): string {
  let base64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  const binary = atob(base64);
  const decoder = new TextDecoder();
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return decoder.decode(bytes);
}

/* ---------------- 访客会话 ---------------- */

export async function verifyVisitor(cookie?: string): Promise<VisitorProfile | null> {
  if (!cookie) return null;
  const parts = cookie.split(".");
  if (parts.length !== 2) return null;
  const [dataB64, sig] = parts;
  const data = fromBase64Url(dataB64);
  // 先用当前密钥比对，失败则尝试上一代密钥（平滑轮换窗口），均需常量时间比较
  const { current, previous } = getSecrets();
  const expectedSig = await hmacSha256(current, data);
  const matched =
    timingSafeEqual(sig, expectedSig) ||
    (previous !== undefined && timingSafeEqual(sig, await hmacSha256(previous, data)));
  if (!matched) return null;
  try {
    const payload = JSON.parse(fromBase64Url(dataB64)) as VisitorProfile & {
      exp: number;
      ep?: number;
    };
    if (payload.exp <= Date.now()) return null;
    // 纪元不匹配（SESSION_EPOCH 已调大）→ 视为已吊销
    if ((payload.ep ?? 1) !== getSessionEpoch()) return null;
    return {
      login: payload.login,
      name: payload.name || "",
      avatar: payload.avatar || "",
      email: payload.email || "",
      provider: payload.provider,
      verified: payload.verified ?? true,
    };
  } catch {
    return null;
  }
}

/* ---------------- 创建访客 Cookie ---------------- */

export async function createVisitorCookie(profile: VisitorProfile): Promise<string> {
  const body = {
    login: profile.login,
    provider: profile.provider || "",
    // OAuth 登录/密码账号登录时携带昵称、头像、邮箱，供导航栏、资料页、私信与关注展示
    name: profile.name || "",
    avatar: profile.avatar || "",
    email: profile.email || "",
    // 与 Cookie maxAge 一致：创作者 24h，访客 7 天
    exp: Date.now() + visitorMaxAgeSeconds(profile.login) * 1000,
    ep: getSessionEpoch(), // 会话纪元：调大 SESSION_EPOCH 即吊销全部旧会话
    // 邮箱未验证的账号不得发私信；OAuth / 存量会话默认视为已验证
    verified: profile.verified ?? true,
  };
  const data = JSON.stringify(body);
  const sig = await hmacSha256(getSecret(), data);
  return `${toBase64Url(data)}.${sig}`;
}

/* ---------------- 会话 ---------------- */

export async function getSession(req: Request): Promise<Session> {
  const cookie = req.headers.get("cookie") || "";
  const get = (name: string) => {
    const m = cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
    return m ? decodeURIComponent(m[1]) : undefined;
  };
  const visitorCookie = get(VISITOR_COOKIE);
  const visitor = await verifyVisitor(visitorCookie);

  // 仅 OAuth 白名单身份才算创作者；邮箱注册账号一律不是（防用户名撞白名单越权）
  const isWhitelisted = isOwnerVisitor(visitor);

  return {
    creator: isWhitelisted,
    visitor: visitor,
  };
}

/** 严格权限校验：仅允许白名单用户访问 */
export function isOwner(session: Session): boolean {
  return session.creator;
}

/** 严格权限校验工具：检查是否为所有者 */
export function requireOwner(session: Session): { allowed: boolean; uid: string | null } {
  if (session.creator) {
    return { allowed: true, uid: OWNER_UID };
  }
  return { allowed: false, uid: null };
}
