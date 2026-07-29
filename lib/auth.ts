import crypto from "crypto";

const SECRET = process.env.AUTH_SECRET || "myblog-secret-change-me";
const PASSWORD = process.env.AUTH_PASSWORD || "myblog2026";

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

/* ---------------- 创作者（账号密码） ---------------- */

export function verifyPassword(pw: string): boolean {
  return pw === PASSWORD;
}

function creatorToken(): string {
  return crypto.createHmac("sha256", SECRET).update("creator-authed").digest("hex");
}

export function createCreatorToken(): string {
  return creatorToken();
}

export function verifyCreator(token?: string): boolean {
  if (!token) return false;
  return token === creatorToken();
}

/* ---------------- 访客（GitHub OAuth） ---------------- */

interface VisitorPayload {
  login: string;
  name: string;
  avatar: string;
  exp: number;
}

function signVisitor(payload: Omit<VisitorPayload, "exp">): string {
  const body: VisitorPayload = { ...payload, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 };
  const data = JSON.stringify(body);
  const sig = crypto.createHmac("sha256", SECRET).update(data).digest("hex");
  return `${Buffer.from(data).toString("base64url")}.${sig}`;
}

export function verifyVisitor(cookie?: string): VisitorProfile | null {
  if (!cookie) return null;
  const [b64, sig] = cookie.split(".");
  if (!b64 || !sig) return null;
  const data = Buffer.from(b64, "base64url").toString("utf-8");
  const expected = crypto.createHmac("sha256", SECRET).update(data).digest("hex");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(data) as VisitorPayload;
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return { login: payload.login, name: payload.name, avatar: payload.avatar };
  } catch {
    return null;
  }
}

export { signVisitor };

/* ---------------- 统一会话读取（用于 API Route） ---------------- */

export function getSession(req: Request): Session {
  const cookie = req.headers.get("cookie") || "";
  const get = (name: string) => {
    const m = cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
    return m ? decodeURIComponent(m[1]) : undefined;
  };
  const creatorTokenVal = get(SESSION_COOKIE);
  const visitorCookie = get(VISITOR_COOKIE);
  return {
    creator: verifyCreator(creatorTokenVal),
    visitor: verifyVisitor(visitorCookie),
  };
}

/** 仅允许创作者；否则返回错误信息（调用方据此返回 401） */
export function requireCreator(session: Session): boolean {
  return session.creator;
}
