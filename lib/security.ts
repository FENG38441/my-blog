/**
 * 后台安全加固库（Edge Runtime，D1 存储 + 本地内存回退）
 * -------------------------------------------------------
 * 1. admin_sessions  服务端会话：闲置 15 分钟自动销毁、12h 硬上限、
 *                    新设备登录时注销该账号全部旧会话
 * 2. login_attempts  门禁登录失败锁定：IP / 用户名各计 5 次锁定到次日（HKT 零点）
 * 3. audit_logs      审计日志：登录、增删改作品、删除评论等后台操作全记录
 */

import { tryGetD1, type D1DatabaseLike } from "./db";
import { getClientIp } from "./rate-limit";

/* ---------------- 常量 ---------------- */

export const ADMIN_COOKIE = "myblog_admin";
export const ADMIN_IDLE_MS = 15 * 60 * 1000; // 闲置 15 分钟自动登出
export const ADMIN_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000; // 会话硬上限 12 小时
export const MAX_LOGIN_FAILURES = 5;

export interface RequestMeta {
  ip: string;
  country: string;
  userAgent: string;
  device: string;
}

/* ---------------- 工具 ---------------- */

export function randomId(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** 从 UA 派生简短设备标签（如 "Windows · Chrome"） */
export function deviceFromUa(ua: string): string {
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Android/i.test(ua)
      ? "Android"
      : /iPhone|iPad|iPod/i.test(ua)
        ? "iOS"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "未知系统";
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /OPR\//i.test(ua)
      ? "Opera"
      : /Firefox\//i.test(ua)
        ? "Firefox"
        : /Chrome\//i.test(ua)
          ? "Chrome"
          : /Safari\//i.test(ua)
            ? "Safari"
            : "浏览器";
  return `${os} · ${browser}`;
}

/** 提取请求元信息（IP / 国家 / UA / 设备） */
export function getReqMeta(req: Request): RequestMeta {
  const userAgent = (req.headers.get("user-agent") || "").slice(0, 300);
  return {
    ip: getClientIp(req),
    country: req.headers.get("cf-ipcountry") || "",
    userAgent,
    device: deviceFromUa(userAgent),
  };
}

/** 下一个 HKT（UTC+8）零点时间戳（毫秒）—— 「锁定到次日」的语义 */
export function nextHktMidnight(now = Date.now()): number {
  const HKT_OFFSET = 8 * 60 * 60 * 1000;
  const shifted = now + HKT_OFFSET;
  const dayStart = Math.floor(shifted / 86400000) * 86400000;
  return dayStart + 86400000 - HKT_OFFSET;
}

/** 时间戳 → HKT 日期标签（"2026-09-28 14:30"），用于锁定提示 */
export function hktDayLabel(ts: number): string {
  return new Date(ts + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
}

/** 从 Cookie 头解析指定 cookie 值 */
export function getCookieValue(cookieHeader: string | null | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const m = cookieHeader.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

/* ---------------- D1 / 内存双写辅助 ---------------- */

type Row = Record<string, unknown>;

async function d1All(db: D1DatabaseLike, sql: string, ...params: unknown[]): Promise<Row[]> {
  try {
    const res = await db.prepare(sql).bind(...params).all<Row>();
    return res.results ?? [];
  } catch {
    return [];
  }
}

async function d1Run(db: D1DatabaseLike, sql: string, ...params: unknown[]): Promise<boolean> {
  try {
    await db.prepare(sql).bind(...params).run();
    return true;
  } catch {
    return false;
  }
}

/* ---------------- 审计日志 ---------------- */

export interface AuditEntry {
  id: number;
  action: string;
  actor: string;
  ip: string;
  country: string;
  device: string;
  target: string;
  detail: string;
  created_at: number;
}

interface AuditLike extends AuditEntry {
  user_agent: string;
}

const DEV_AUDITS: AuditLike[] = [];

/** 记录审计日志（best-effort：失败不影响主流程） */
export async function logAudit(
  req: Request | null,
  action: string,
  opts: { actor?: string; target?: string; detail?: string } = {}
): Promise<void> {
  const meta = getReqMeta(req ?? new Request("https://local"));
  const entry: AuditLike = {
    id: 0,
    action,
    actor: opts.actor ?? "",
    ip: meta.ip,
    country: meta.country,
    user_agent: meta.userAgent,
    device: meta.device,
    target: opts.target ?? "",
    detail: opts.detail ?? "",
    created_at: Date.now(),
  };

  const db = tryGetD1();
  if (db) {
    await d1Run(
      db,
      `INSERT INTO audit_logs (action, actor, ip, country, user_agent, device, target, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      entry.action, entry.actor, entry.ip, entry.country, entry.user_agent,
      entry.device, entry.target, entry.detail, entry.created_at
    );
    return;
  }
  // 本地开发：内存环形缓冲（500 条）
  entry.id = DEV_AUDITS.length + 1;
  DEV_AUDITS.push(entry);
  if (DEV_AUDITS.length > 500) DEV_AUDITS.shift();
}

/** 读取审计日志（最新在前） */
export async function listAuditAsync(limit = 100): Promise<AuditEntry[]> {
  const db = tryGetD1();
  if (db) {
    const rows = await d1All(
      db,
      `SELECT id, action, actor, ip, country, device, target, detail, created_at
       FROM audit_logs ORDER BY created_at DESC LIMIT ?`,
      Math.min(300, Math.max(1, limit))
    );
    return rows as unknown as AuditEntry[];
  }
  return DEV_AUDITS.slice(-limit).reverse();
}

/* ---------------- 登录失败锁定（IP / 用户名，5 次锁定到次日） ---------------- */

interface LockState {
  failCount: number;
  lockedUntil: number;
}

interface AttemptRow {
  fail_count: number;
  locked_until: number;
}

const DEV_ATTEMPTS = new Map<string, LockState>();

function attemptKey(keyType: "ip" | "user", keyValue: string): string {
  return `${keyType}:${keyValue}`;
}

/** 查询锁定状态（返回 0 表示未锁定） */
export async function getLoginLock(
  keyType: "ip" | "user",
  keyValue: string
): Promise<{ lockedUntil: number; failCount: number }> {
  const db = tryGetD1();
  if (db) {
    const rows = await d1All(
      db,
      `SELECT fail_count, locked_until FROM login_attempts WHERE key_type = ? AND key_value = ?`,
      keyType, keyValue
    );
    const row = rows[0] as unknown as AttemptRow | undefined;
    return {
      failCount: row?.fail_count ?? 0,
      lockedUntil: row?.locked_until ?? 0,
    };
  }
  const st = DEV_ATTEMPTS.get(attemptKey(keyType, keyValue));
  return { lockedUntil: st?.lockedUntil ?? 0, failCount: st?.failCount ?? 0 };
}

/** 记录一次失败（达到 5 次 → 锁定到次日 HKT 零点；已锁定时不续期） */
export async function recordLoginFailure(keyType: "ip" | "user", keyValue: string): Promise<void> {
  const now = Date.now();
  const { failCount, lockedUntil } = await getLoginLock(keyType, keyValue);
  if (lockedUntil > now) return; // 已锁定：不重复计数、不续期

  const nextCount = failCount + 1;
  const newLockedUntil = nextCount >= MAX_LOGIN_FAILURES ? nextHktMidnight(now) : 0;

  const db = tryGetD1();
  if (db) {
    await d1Run(
      db,
      `INSERT INTO login_attempts (key_type, key_value, fail_count, locked_until, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(key_type, key_value) DO UPDATE SET
         fail_count = excluded.fail_count,
         locked_until = excluded.locked_until,
         updated_at = excluded.updated_at`,
      keyType, keyValue, nextCount, newLockedUntil, now
    );
    return;
  }
  DEV_ATTEMPTS.set(attemptKey(keyType, keyValue), {
    failCount: nextCount,
    lockedUntil: newLockedUntil,
  });
}

/** 登录成功后清零失败计数 */
export async function clearLoginFailures(keyType: "ip" | "user", keyValue: string): Promise<void> {
  const db = tryGetD1();
  if (db) {
    await d1Run(
      db,
      `DELETE FROM login_attempts WHERE key_type = ? AND key_value = ?`,
      keyType, keyValue
    );
    return;
  }
  DEV_ATTEMPTS.delete(attemptKey(keyType, keyValue));
}

/* ---------------- 后台服务端会话 ---------------- */

interface AdminSessionRow {
  id: string;
  login: string;
  created_at: number;
  last_seen: number;
}

/**
 * 创建后台会话（新设备登录时，先注销该账号全部旧会话）
 * 返回会话 ID（写入 myblog_admin Cookie）
 */
export async function createAdminSession(login: string, meta: RequestMeta): Promise<string> {
  const db = tryGetD1();
  const sid = randomId();
  const now = Date.now();

  if (db) {
    // 注销该账号全部旧会话（含 48h 前的僵尸行）——单活跃会话模型
    await d1Run(
      db,
      `DELETE FROM admin_sessions WHERE login = ? OR last_seen < ?`,
      login, now - 48 * 60 * 60 * 1000
    );
    await d1Run(
      db,
      `INSERT INTO admin_sessions (id, login, ip, country, user_agent, device, created_at, last_seen)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      sid, login, meta.ip, meta.country, meta.userAgent, meta.device, now, now
    );
    return sid;
  }

  // 本地开发：内存会话表
  const g = globalThis as unknown as { __devAdminSessions?: Map<string, AdminSessionRow & { meta: RequestMeta }> };
  if (!g.__devAdminSessions) g.__devAdminSessions = new Map();
  const store = g.__devAdminSessions;
  for (const [k, v] of store) {
    if (v.login === login) store.delete(k); // 注销旧会话
  }
  store.set(sid, { id: sid, login, created_at: now, last_seen: now, meta });
  return sid;
}

/**
 * 读取并校验后台会话（滑动续期）：
 * - 会话不存在 → null
 * - 闲置超过 15 分钟 → 销毁并返回 null
 * - 距创建超过 12 小时（硬上限）→ 销毁并返回 null
 */
export async function getAdminSession(sid: string | null): Promise<AdminSessionRow | null> {
  if (!sid) return null;
  const now = Date.now();
  const db = tryGetD1();

  if (db) {
    const rows = await d1All(
      db,
      `SELECT id, login, created_at, last_seen FROM admin_sessions WHERE id = ?`,
      sid
    );
    const row = rows[0] as unknown as AdminSessionRow | undefined;
    if (!row) return null;
    if (now - row.last_seen > ADMIN_IDLE_MS || now - row.created_at > ADMIN_SESSION_MAX_AGE_MS) {
      await destroyAdminSession(sid);
      return null;
    }
    await d1Run(db, `UPDATE admin_sessions SET last_seen = ? WHERE id = ?`, now, sid);
    return row;
  }

  const g = globalThis as unknown as { __devAdminSessions?: Map<string, AdminSessionRow & { meta: RequestMeta }> };
  const row = g.__devAdminSessions?.get(sid);
  if (!row) return null;
  if (now - row.last_seen > ADMIN_IDLE_MS || now - row.created_at > ADMIN_SESSION_MAX_AGE_MS) {
    g.__devAdminSessions?.delete(sid);
    return null;
  }
  row.last_seen = now;
  return row;
}

/** 销毁指定后台会话（登出 / 闲置超时） */
export async function destroyAdminSession(sid: string | null): Promise<void> {
  if (!sid) return;
  const db = tryGetD1();
  if (db) {
    await d1Run(db, `DELETE FROM admin_sessions WHERE id = ?`, sid);
    return;
  }
  const g = globalThis as unknown as { __devAdminSessions?: Map<string, AdminSessionRow> };
  g.__devAdminSessions?.delete(sid);
}

/**
 * API 守卫：要求 OAuth 创作者身份 + 有效后台（MFA）会话
 * - 非创作者 → 403
 * - 创作者但无有效后台会话（未过 MFA / 闲置超时 / 已被新设备注销）→ 401
 */
export async function resolveAdminSession(
  req: Request,
  session: { creator: boolean }
): Promise<
  | { ok: true; adminSession: { id: string; login: string } }
  | { ok: false; status: 401 | 403 }
> {
  if (!session.creator) return { ok: false, status: 403 };
  const sid = getCookieValue(req.headers.get("cookie"), ADMIN_COOKIE);
  const adminSession = await getAdminSession(sid);
  if (!adminSession) return { ok: false, status: 401 };
  return { ok: true, adminSession };
}
