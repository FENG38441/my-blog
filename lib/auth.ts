/** 延迟获取 AUTH_SECRET（避免构建时因 env 未设而抛错） */
function getSecret(): string {
  const v = process.env.AUTH_SECRET;
  if (!v) throw new Error("AUTH_SECRET 环境变量未设置，请在 Cloudflare Pages 控制台中配置");
  return v;
}

/** 延迟获取创作者密码 */
function getCreatorPassword(): string {
  const v = process.env.CREATOR_PW || process.env.AUTH_PASSWORD;
  if (!v) throw new Error("CREATOR_PW 或 AUTH_PASSWORD 环境变量未设置");
  return v;
}

/** 创作者会话 Cookie */
export const SESSION_COOKIE = "myblog_session";
/** 访客（GitHub OAuth）会话 Cookie */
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
  return pw === getCreatorPassword();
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

/* ---------------- 访客（GitHub OAuth） ---------------- */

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
  return {
    creator: await verifyCreator(creatorTokenVal),
    visitor: await verifyVisitor(visitorCookie),
  };
}

/** 仅允许创作者；否则返回错误信息（调用方据此返回 401） */
export function requireCreator(session: Session): boolean {
  return session.creator;
}
