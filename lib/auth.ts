/** 延迟获取 AUTH_SECRET（避免构建时因 env 未设而抛错） */
function getSecret(): string {
  return process.env.AUTH_SECRET || "Kd9s72GhwPmNqR4bTz8vXcA6jLf3yS5aE";
}

/** 延迟获取创作者密码 */
function getCreatorPassword(): string {
  return process.env.CREATOR_PW || process.env.AUTH_PASSWORD || "Vvv125873Brion";
}

/** 所有者唯一标识（硬编码，仅创作者身份） */
export const OWNER_UID = "creator";

/** 允许访问后台的 GitHub/Gitee 用户名白名单 */
export const OWNER_USERNAMES = new Set(["Vvv1940905115", "dataspac"]);

/** 创作者会话 Cookie */
export const SESSION_COOKIE = "myblog_session";
/** 访客（Gitee OAuth）会话 Cookie */
export const VISITOR_COOKIE = "myblog_visitor";
/** OAuth state 防 CSRF Cookie */
export const OAUTH_STATE_COOKIE = "myblog_oauth_state";

export interface VisitorProfile {
  login: string;
  name: string;
  avatar: string;
}

interface VisitorPayload extends VisitorProfile {
  exp: number;
}

export interface Session {
  creator: boolean;
  visitor: VisitorProfile | null;
}

/* ---------------- Web Crypto 工具 ---------------- */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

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

/** 生成随机 hex 字符串 */
export function randomHex(bytes: number = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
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

/* ---------------- 创作者（账号密码） ---------------- */

export function verifyPassword(pw: string): boolean {
  const input = (pw || "").trim();
  const expected = getCreatorPassword().trim();
  return input === expected && input.length > 0;
}

export async function createCreatorToken(): Promise<string> {
  const body = { exp: Date.now() + 1000 * 60 * 60 * 24 * 7 };
  const data = JSON.stringify(body);
  const sig = await hmacSha256(getSecret(), data);
  return `${toBase64Url(data)}.${sig}`;
}

export async function verifyCreator(cookie?: string): Promise<boolean> {
  if (!cookie) return false;
  const parts = cookie.split(".");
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

/* ---------------- 访客（Gitee OAuth） ---------------- */

export async function signVisitor(profile: VisitorProfile): Promise<string> {
  const payload: VisitorPayload = {
    ...profile,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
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
    return { login: payload.login, name: payload.name, avatar: payload.avatar };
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
  const creatorTokenVal = get(SESSION_COOKIE);
  const visitorCookie = get(VISITOR_COOKIE);
  const visitor = await verifyVisitor(visitorCookie);
  
  // 仅当访客用户名在白名单内，才视为拥有者
  const isWhitelisted = !!visitor && OWNER_USERNAMES.has(visitor.login);
  
  return {
    creator: isWhitelisted, // 仅白名单用户视为 creator (拥有后台权限)
    visitor: visitor,
  };
}

/** 仅允许创作者；否则返回错误信息（调用方据此返回 401） */
export function requireCreator(session: Session): boolean {
  return session.creator;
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
