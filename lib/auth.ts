function getSecret(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { getRequestContext } = eval("require")("@cloudflare/next-on-pages");
    return getRequestContext()?.env?.AUTH_SECRET || process.env.AUTH_SECRET || "myblog-secret-change-me";
  } catch {
    return process.env.AUTH_SECRET || "myblog-secret-change-me";
  }
}

const PASSWORD = process.env.AUTH_PASSWORD || "Vvv125873Brion";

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

export interface Session {
  creator: boolean;
  visitor: VisitorProfile | null;
}

/* ---------------- Web Crypto 工具 ---------------- */

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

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
  return pw === PASSWORD;
}

let _creatorToken: string | null = null;

/** 懒计算一次，后续用缓存比对 */
async function computeCreatorToken(): Promise<string> {
  const SECRET = getSecret();
  if (_creatorToken) return _creatorToken;
  _creatorToken = await hmacSha256(SECRET, "creator-authed");
  return _creatorToken;
}

export async function createCreatorToken(): Promise<string> {
  return computeCreatorToken();
}

export async function verifyCreator(token?: string): Promise<boolean> {
  if (!token) return false;
  const expected = await computeCreatorToken();
  return timingSafeEqual(token, expected);
}

/* ---------------- 访客（GitHub OAuth） ---------------- */

interface VisitorPayload {
  login: string;
  name: string;
  avatar: string;
  exp: number;
}

export async function signVisitor(payload: Omit<VisitorPayload, "exp">): Promise<string> {
  const SECRET = getSecret();
  const body: VisitorPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
  };
  const data = JSON.stringify(body);
  const sig = await hmacSha256(SECRET, data);
  return `${toBase64Url(data)}.${sig}`;
}

export async function verifyVisitor(cookie?: string): Promise<VisitorProfile | null> {
  const SECRET = getSecret();
  if (!cookie) return null;
  const [b64, sig] = cookie.split(".");
  if (!b64 || !sig) return null;

  let data: string;
  try {
    data = fromBase64Url(b64);
  } catch {
    return null;
  }

  const expected = await hmacSha256(SECRET, data);
  if (!timingSafeEqual(sig, expected)) return null;

  try {
    const payload = JSON.parse(data) as VisitorPayload;
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return { login: payload.login, name: payload.name, avatar: payload.avatar };
  } catch {
    return null;
  }
}

/* ---------------- 统一会话读取（用于 API Route） ---------------- */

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
