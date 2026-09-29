/**
 * 后台安全加固库（Edge Runtime，D1 存储 + 本地内存回退）
 * -------------------------------------------------------
 * 1. 后台鉴权：仅白名单 OAuth 创作者（getSession().creator）可访问后台页与写接口。
 *    说明：后台二次验证（MFA / TOTP 动态码）与「后台独立会话」已按需求移除，
 *    现在后台门禁 = OAuth 白名单身份本身；不再有 admin_sessions 会话表参与鉴权。
 * 2. audit_logs  审计日志：登录、增删改作品、删除评论等后台操作全记录
 */

import { tryGetD1, type D1DatabaseLike } from "./db";
import { getClientIp } from "./rate-limit";

/* ---------------- 类型 ---------------- */

export interface RequestMeta {
  ip: string;
  country: string;
  location: string;
  userAgent: string;
  device: string;
}

/* ---------------- 工具 ---------------- */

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

/** 从 Cloudflare 请求上下文提取地理位置（如 "Los Angeles, California"），无则返回空串 */
function getCfLocation(): string {
  try {
    const cfCtx = Symbol.for("__cloudflare-context__");
    const pagesCtx = Symbol.for("__cloudflare-request-context__");
    const g = globalThis as unknown as Record<symbol, { cf?: { city?: unknown; region?: unknown } } | undefined>;
    const cf = g[cfCtx]?.cf ?? g[pagesCtx]?.cf;
    const city = typeof cf?.city === "string" ? cf.city : "";
    const region = typeof cf?.region === "string" ? cf.region : "";
    return [city, region].filter(Boolean).join(", ");
  } catch {
    return "";
  }
}

/** 提取请求元信息（IP / 国家 / 地理位置 / UA / 设备） */
export function getReqMeta(req: Request): RequestMeta {
  const userAgent = (req.headers.get("user-agent") || "").slice(0, 300);
  return {
    ip: getClientIp(req),
    country: req.headers.get("cf-ipcountry") || "",
    location: getCfLocation(),
    userAgent,
    device: deviceFromUa(userAgent),
  };
}

/* ---------------- 后台鉴权守卫 ---------------- */

/** 后台守卫入参：OAuth 会话（结构性类型，避免与 lib/auth 循环依赖） */
export interface OwnerSessionLike {
  creator: boolean;
  visitor?: { login?: string } | null;
}

export type OwnerGuardResult =
  | { ok: true; login: string }
  | { ok: false; status: 403 };

/**
 * API 守卫：要求 OAuth 白名单创作者身份。
 * - 非创作者（未登录 / 非白名单）→ 403
 * - 创作者 → 放行，返回其 login（用于审计日志 actor）
 *
 * 注意：后台二次验证（MFA）已移除，因此这里不再有「已登录但未过 MFA → 401」的分支。
 */
export function requireOwner(session: OwnerSessionLike): OwnerGuardResult {
  if (!session.creator) return { ok: false, status: 403 };
  return { ok: true, login: session.visitor?.login ?? "" };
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

/* ---------------- 异常登录检测 ---------------- */

/**
 * 检测本次登录是否为异常登录：与该账号历史成功登录记录比对，
 * 首次出现过的 设备 / 国家 / IP 视为异常特征。
 * 返回逗号分隔的机器键（如 "device,region"），空串 = 常规登录或首次登录（建立基准）。
 * 必须在写入本次 oauth_login 审计记录之前调用，否则当前记录会污染历史比对。
 */
export async function detectLoginAnomaly(actor: string, meta: RequestMeta): Promise<string> {
  try {
    const db = tryGetD1();
    if (!db || !actor) return "";
    const rows = await d1All(
      db,
      `SELECT ip, country, device FROM audit_logs
       WHERE action = 'oauth_login' AND actor = ? AND created_at < ?
       ORDER BY created_at DESC LIMIT 200`,
      actor,
      Date.now()
    );
    // 无历史记录：首次登录，建立基准，不算异常
    if (rows.length === 0) return "";
    const tags: string[] = [];
    if (!rows.some((r) => r.device === meta.device)) tags.push("device");
    if (!rows.some((r) => r.country === meta.country)) tags.push("region");
    if (!rows.some((r) => r.ip === meta.ip)) tags.push("ip");
    return tags.join(",");
  } catch {
    // 检测失败不影响登录主流程
    return "";
  }
}

/* ---------------- 审计日志 ---------------- */

export interface AuditEntry {
  id: number;
  action: string;
  actor: string;
  ip: string;
  country: string;
  location: string;
  device: string;
  target: string;
  detail: string;
  /** 异常登录标记（0007 迁移）：逗号分隔的机器键 device/region/ip，空串=常规登录 */
  anomaly: string;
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
  opts: { actor?: string; target?: string; detail?: string; anomaly?: string } = {}
): Promise<void> {
  const meta = getReqMeta(req ?? new Request("https://local"));
  const entry: AuditLike = {
    id: 0,
    action,
    actor: opts.actor ?? "",
    ip: meta.ip,
    country: meta.country,
    location: meta.location,
    user_agent: meta.userAgent,
    device: meta.device,
    target: opts.target ?? "",
    detail: opts.detail ?? "",
    anomaly: opts.anomaly ?? "",
    created_at: Date.now(),
  };

  const db = tryGetD1();
  if (db) {
    const full = await d1Run(
      db,
      `INSERT INTO audit_logs (action, actor, ip, country, location, user_agent, device, target, detail, anomaly, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      entry.action, entry.actor, entry.ip, entry.country, entry.location, entry.user_agent,
      entry.device, entry.target, entry.detail, entry.anomaly, entry.created_at
    );
    if (!full) {
      // 兼容未执行 0007 迁移（无 anomaly 列）：退回 0006 结构
      const withLocation = await d1Run(
        db,
        `INSERT INTO audit_logs (action, actor, ip, country, location, user_agent, device, target, detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        entry.action, entry.actor, entry.ip, entry.country, entry.location, entry.user_agent,
        entry.device, entry.target, entry.detail, entry.created_at
      );
      if (!withLocation) {
        // 兼容未执行 0006 迁移（无 location 列）的旧表结构
        await d1Run(
          db,
          `INSERT INTO audit_logs (action, actor, ip, country, user_agent, device, target, detail, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          entry.action, entry.actor, entry.ip, entry.country, entry.user_agent,
          entry.device, entry.target, entry.detail, entry.created_at
        );
      }
    }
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
      // SELECT *：兼容未执行 0006 迁移（无 location 列）的旧表结构
      `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?`,
      Math.min(300, Math.max(1, limit))
    );
    return rows as unknown as AuditEntry[];
  }
  return DEV_AUDITS.slice(-limit).reverse();
}
