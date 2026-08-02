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

/** 所有者唯一标识（硬编码） */
export const OWNER_UID = "creator";

/** 允许访问后台的 GitHub/Gitee 用户名白名单
 *  从环境变量 ALLOWED_USERNAMES 读取，支持逗号分隔，例如：
 *  ALLOWED_USERNAMES=Vvv1940905115,dataspac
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
  // 回退默认值（仅在未配置环境变量时使用，生产环境务必设置 ALLOWED_USERNAMES）
  return new Set(["Vvv1940905115", "dataspac"]);
}

/** 访客会话 Cookie */
export const VISITOR_COOKIE = "myblog_visitor";
/** OAuth state 防 CSRF Cookie */
export const OAUTH_STATE_COOKIE = "myblog_oauth_state";
/** 创作者会话 Cookie（密码登录） */
export const SESSION_COOKIE = "myblog_session";

export interface VisitorProfile {
  login: string;
  name: string;
  avatar: string;
  /** Primary email from OAuth provider */
  email: string;
  /** OAuth provider: "github" | "gitee" */
  provider?: string;
  /** OAuth access token for fetching full profile data on-demand */
  accessToken?: string;
  /** OAuth refresh token (Gitee) for renewing expired access tokens */
  refreshToken?: string;
}

interface VisitorPayload extends VisitorProfile {
  exp: number;
  /** Unix timestamp (ms) when the access token expires, 0 = never */
  tokenExpiresAt?: number;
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

/** 常量时间字符串比较，防时序攻击 */
function timingSafeEqual(a: string, b: string): boolean {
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

/* ---------------- 创作者（密码认证） ---------------- */

const PASSWORD = process.env.AUTH_PASSWORD || "Vvv125873Brion";

export function verifyPassword(pw: string): boolean {
  return pw === PASSWORD;
}

export async function createCreatorToken(): Promise<string> {
  const body = { exp: Date.now() + 1000 * 60 * 60 * 24 * 7 };
  const data = JSON.stringify(body);
  const sig = await hmacSha256(getSecret(), data);
  return `${toBase64Url(data)}.${sig}`;
}

export async function verifyCreator(token?: string): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [dataB64, sig] = parts;
  const expectedSig = await hmacSha256(getSecret(), fromBase64Url(dataB64));
  if (!timingSafeEqual(sig, expectedSig)) return false;
  try {
    const payload = JSON.parse(fromBase64Url(dataB64)) as { exp: number };
    return payload.exp > Date.now();
  } catch {
    return false;
  }
}

/* ---------------- 访客（OAuth） ---------------- */

export async function signVisitor(profile: VisitorProfile & { tokenExpiresAt?: number }): Promise<string> {
  const payload: VisitorPayload = {
    ...profile,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    tokenExpiresAt: profile.tokenExpiresAt || 0,
  };
  const data = JSON.stringify(payload);
  const sig = await hmacSha256(getSecret(), data);
  return `${toBase64Url(data)}.${sig}`;
}

export async function verifyVisitor(cookie?: string): Promise<VisitorProfile | null> {
  if (!cookie) return null;
  const parts = cookie.split(".");
  if (parts.length !== 2) return null;
  const [dataB64, sig] = parts;
  const expectedSig = await hmacSha256(getSecret(), fromBase64Url(dataB64));
  if (!timingSafeEqual(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(fromBase64Url(dataB64)) as VisitorPayload;
    if (payload.exp <= Date.now()) return null;
    return {
      login: payload.login,
        name: payload.name,
        avatar: payload.avatar,
        email: payload.email || "",
        provider: payload.provider,
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
    };
  } catch {
    return null;
  }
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

  // 仅当访客用户名在白名单内，才视为拥有者
  const isWhitelisted = !!visitor && getOwnerUsernames().has(visitor.login);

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
