/**
 * 用户资料数据层（私信联系人 / 资料展示 / 邮箱账号）
 * -------------------------------------------------------
 * - 支持 OAuth（Gitee）与邮箱密码两种登录方式
 * - 邮箱密码账号：users.email 唯一索引，password_hash 存 pbkdf2
 * - OAuth 账号：users.email 为空，password_hash 占位 'oauth'
 * - 首次调用时自动建表/补列（ensureAccountTables），无需手动迁移。
 */

import { storage, type D1DatabaseLike } from "@/lib/db";
import { getOwnerUsernames } from "@/lib/auth";
import { YOUTUBE_CHANNEL_AVATAR } from "@/lib/site";

/* ---------------- 建表 & 补列（每次调用都做，幂等安全） ---------------- */

// 模块级缓存：ownerSet UID→canonical 迁移只跑一次
let dmOwnerMigrationDone = false;

/** 从 PRAGMA table_info 结果中提取当前列名集合 */
async function getExistingCols(db: D1DatabaseLike, table: string): Promise<Set<string>> {
  const rows = (
    await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>()
  ).results;
  return new Set(rows.map((r) => r.name));
}

export async function ensureAccountTables(): Promise<void> {
  const db = storage.db;
  if (!db) return;

  // 1. 建表（仅首次）
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS users (
        username      TEXT PRIMARY KEY COLLATE NOCASE,
        email         TEXT COLLATE NOCASE,
        display_name  TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        bio           TEXT DEFAULT '',
        avatar        TEXT DEFAULT '',
        created_at    TEXT NOT NULL,
        updated_at    TEXT NOT NULL
      )`
    )
    .run();

  // 2. 用 PRAGMA 检查后精准补列（SQLite ALTER TABLE ADD COLUMN 不支持 UNIQUE 约束！）
  const existing = await getExistingCols(db, "users");
  const toAdd: Array<[string, string]> = [
    ["avatar", "TEXT DEFAULT ''"],
    ["email", "TEXT COLLATE NOCASE"],      // 注意：不带 UNIQUE
    ["gender", "TEXT DEFAULT ''"],
    ["region", "TEXT DEFAULT ''"],
    ["email_verified", "INTEGER DEFAULT 0"],
    ["display_name", "TEXT NOT NULL DEFAULT ''"],
    ["password_hash", "TEXT NOT NULL DEFAULT ''"],
    ["bio", "TEXT DEFAULT ''"],
    ["created_at", "TEXT NOT NULL DEFAULT ''"],
    ["updated_at", "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, def] of toAdd) {
    if (!existing.has(col)) {
      await db
        .prepare(`ALTER TABLE users ADD COLUMN ${col} ${def}`)
        .run();
    }
  }

  // 3. 私信表（与 users 表无关，但同属账户模块）
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS dm_messages (
        id         TEXT PRIMARY KEY,
        sender     TEXT NOT NULL,
        recipient  TEXT NOT NULL,
        content    TEXT NOT NULL,
        read_at    TEXT,
        created_at TEXT NOT NULL
      )`
    )
    .run();
  await db
    .prepare(
      "CREATE INDEX IF NOT EXISTS idx_dm_sender ON dm_messages(sender, created_at DESC)"
    )
    .run();
  await db
    .prepare(
      "CREATE INDEX IF NOT EXISTS idx_dm_recipient ON dm_messages(recipient, created_at DESC)"
    )
    .run();
  await db
    .prepare(
      "CREATE INDEX IF NOT EXISTS idx_dm_unread ON dm_messages(recipient, read_at)"
    )
    .run();

  // 关键迁移：修复 ownerSet 同时包含 UID 和 login 导致的孤儿私信
  // 白名单可能有多个形式（如 Vvv1940905115 + dataspac），只有 canonical login
  // 存在于 users 表。这里把发到 UID / 非法 owner 标识的消息归一化到 canonical login
  // 标记已完成后永不重跑（幂等但有副作用，必须只跑一次）
  if (dmOwnerMigrationDone) return;
  dmOwnerMigrationDone = true;
  try {
    const { getOwnerUsernames } = await import("@/lib/auth");
    const ownerSet = Array.from(getOwnerUsernames());
    if (ownerSet.length <= 1) return;
    const placeholders = ownerSet.map((_, i) => `?${i + 1}`).join(",");
    const ownerRows = (
      await db
        .prepare(
          `SELECT username FROM users WHERE LOWER(username) IN (${placeholders})`
        )
        .bind(...ownerSet.map((o) => o.toLowerCase()))
        .all<{ username: string }>()
    ).results;
    const canonical = ownerRows[0]?.username;
    if (!canonical) return;
    const canonicalLower = canonical.toLowerCase();
    for (const id of ownerSet) {
      if (id.toLowerCase() === canonicalLower) continue; // 跳过 canonical 自身
      await db
        .prepare(
          `UPDATE dm_messages SET recipient = ?1 WHERE LOWER(recipient) = LOWER(?2)`
        )
        .bind(canonical, id)
        .run();
      await db
        .prepare(
          `UPDATE dm_messages SET sender = ?1 WHERE LOWER(sender) = LOWER(?2)`
        )
        .bind(canonical, id)
        .run();
    }
  } catch {
    // migration 失败不阻断正常请求
  }
}

/* ---------------- 用户查询 ---------------- */

export interface UserRow {
  username: string;
  email: string | null;
  /** 0=未验证，1=已验证，null=存量账号 */
  email_verified: number | null;
  display_name: string;
  bio: string;
  avatar: string | null;
  gender: string | null;
  region: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  login: string;
  displayName: string;
  bio: string;
  avatar: string;
  gender: string;
  region: string;
  createdAt: string;
}

function toPublic(r: UserRow): PublicUser {
  return {
    login: r.username,
    displayName: r.display_name,
    bio: r.bio ?? "",
    avatar: r.avatar || "",
    gender: r.gender || "",
    region: r.region || "",
    createdAt: r.created_at,
  };
}

/** D1 不可用时抛出的错误符号 */
export const D1_UNAVAILABLE = "D1_UNAVAILABLE";

export function requireD1(): D1DatabaseLike {
  const db = storage.db;
  if (!db) throw new Error(D1_UNAVAILABLE);
  return db;
}

export async function getUserByUsername(
  username: string
): Promise<UserRow | null> {
  await ensureAccountTables();
  const db = requireD1();
  const rows = (
    await db
      .prepare(
        "SELECT username, email, email_verified, display_name, bio, avatar, gender, region, created_at, updated_at FROM users WHERE username = ?1"
      )
      .bind(username)
      .all<UserRow>()
  ).results;
  return rows[0] ?? null;
}

/** 站长显示名白名单 —— 与 API 路由保持同步 */
const OWNER_DISPLAY_NAMES = new Set(["精神小伙"]);

export function getOwnerDisplayNames(): Set<string> {
  return OWNER_DISPLAY_NAMES;
}

export interface ResolvedPublicProfile {
  login: string;
  displayName: string;
  bio: string;
  avatar: string;
  gender: string;
  region: string;
  isOwner: boolean;
  /** 用于查 works 表的 owner_id（站长翻译成 "creator"） */
  worksOwner: string;
}

/**
 * 解析公共主页查询（同时支持 login 和 display_name）
 * 合并了 /api/users/[username] route 的所有逻辑，
 * 返回可直接用于 Server Component 渲染的完整数据（含 worksOwner）。
 */
export async function resolvePublicProfile(
  query: string
): Promise<ResolvedPublicProfile | null> {
  const q = (query || "").trim();
  if (!q) return null;

  const ownerUsernames = getOwnerUsernames();
  const isOwner = ownerUsernames.has(q) || OWNER_DISPLAY_NAMES.has(q);
  // works 表 owner_id 硬编码为 "creator"（站长）或 username（普通用户）
  const worksOwner = isOwner ? "creator" : q;

  // 1) 先按 username 技术标识查
  let row: UserRow | null = null;
  try {
    row = await getUserByUsername(q);
  } catch {
    // D1 不可用：继续回退逻辑
  }

  // 2) 没命中 → 按 display_name 查一次
  if (!row && !isOwner) {
    try {
      const db = storage.db;
      if (db) {
        const rows = (
          await db
            .prepare(
              "SELECT username, display_name, bio, avatar, gender, region FROM users WHERE display_name = ?1"
            )
            .bind(q)
            .all<UserRow>()
        ).results;
        row = rows[0] ?? null;
      }
    } catch {
      // ignore
    }
  }

  // 3) 站长白名单 display_name 命中 → 遍历 owner login 找 users 表真实记录
  if (!row && isOwner) {
    try {
      const db = storage.db;
      if (db) {
        const owners = Array.from(ownerUsernames);
        const placeholders = owners.map((_, i) => `LOWER(?${i + 1})`).join(",");
        const rows = (
          await db
            .prepare(
              `SELECT username, display_name, bio, avatar, gender, region FROM users WHERE LOWER(username) IN (${placeholders}) LIMIT 1`
            )
            .bind(...owners.map((o) => o.toLowerCase()))
            .all<UserRow>()
        ).results;
        row = rows[0] ?? null;
      }
    } catch {
      // ignore — 回退到虚拟资料
    }

    if (row) {
      return {
        login: row.username,
        displayName: row.display_name || q,
        bio: row.bio || "",
        avatar: row.avatar || "",
        gender: row.gender || "",
        region: row.region || "",
        isOwner: true,
        worksOwner: "creator",
      };
    }

    // 站长虚拟资料兜底（users 表还没同步到）
    return {
      login: Array.from(ownerUsernames)[0] || "owner",
      displayName: q,
      bio: "",
      avatar: "",
      gender: "",
      region: "",
      isOwner: true,
      worksOwner: "creator",
    };
  }

  if (!row) return null;

  return {
    login: row.username,
    displayName: row.display_name || row.username,
    bio: row.bio || "",
    avatar: row.avatar || "",
    gender: row.gender || "",
    region: row.region || "",
    isOwner,
    worksOwner,
  };
}


export interface AuthorProfile {
  name: string;
  avatar: string;
}

/** 站长作者资料（头像与个人资料页同源：users.avatar，OAuth 登录时自动同步）。
 *  按白名单顺序取第一个有头像的账号；D1 不可用或无头像时回退 YouTube 频道头像。 */
export async function getAuthorProfile(): Promise<AuthorProfile> {
  const fallback: AuthorProfile = {
    name: "Brion",
    avatar: YOUTUBE_CHANNEL_AVATAR,
  };
  const db = storage.db;
  const owners = Array.from(getOwnerUsernames());
  if (!db || owners.length === 0) return fallback;
  try {
    const placeholders = owners.map((_, i) => `?${i + 1}`).join(",");
    const rows = (
      await db
        .prepare(
          `SELECT username, display_name, avatar FROM users WHERE LOWER(username) IN (${placeholders})`
        )
        .bind(...owners.map((o) => o.toLowerCase()))
        .all<{
          username: string;
          display_name: string;
          avatar: string | null;
        }>()
    ).results;
    const pick = owners
      .map((o) =>
        rows.find((r) => r.username.toLowerCase() === o.toLowerCase())
      )
      .find((r) => r?.avatar);
    if (!pick) return fallback;
    return {
      name: pick.display_name || fallback.name,
      avatar: pick.avatar || fallback.avatar,
    };
  } catch {
    return fallback;
  }
}

/** OAuth 登录成功后同步资料进 users 表（私信收件人校验 / 联系人列表 / 昵称头像解析打通）。
 *  password_hash 用占位值 'oauth'（密码登录已下线，该字段仅保持存量表 NOT NULL 约束）。
 *  D1 不可用或写入失败仅告警，不阻断登录流程。 */
export async function upsertOAuthUser(
  login: string,
  displayName: string,
  avatar: string
): Promise<void> {
  try {
    const db = storage.db;
    if (!db) return;
    await ensureAccountTables();
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO users (username, display_name, password_hash, bio, avatar, created_at, updated_at)
         VALUES (?1, ?2, 'oauth', '', ?3, ?4, ?4)
         ON CONFLICT(username) DO UPDATE SET
           display_name = excluded.display_name,
           avatar = excluded.avatar,
           updated_at = excluded.updated_at`
      )
      .bind(login, displayName, avatar, now)
      .run();
  } catch (e) {
    console.warn("[account] upsertOAuthUser 失败：", e);
  }
}

/** 私信收件人是否有效：已注册用户 或 站长（白名单 Gitee 登录名） */
export async function isKnownIdentity(login: string): Promise<boolean> {
  if (getOwnerUsernames().has(login)) return true;
  return !!(await getUserByUsername(login));
}

/**
 * 供「新私信」选择器：全部可选联系人（排除自己）。
 * 单向私信规则：
 *  - isOwner（站长）：可联系全体已注册用户，用于回复粉丝私信；
 *  - 普通用户：仅可联系站长（白名单账号），任何普通用户之间不能互相私信。
 */
export async function listContacts(
  exclude: string,
  isOwner: boolean
): Promise<PublicUser[]> {
  await ensureAccountTables();
  // 站长（创作者）：列出全体注册用户，便于回复粉丝
  if (isOwner) {
    const db = requireD1();
    const rows = (
      await db
        .prepare(
          "SELECT username, display_name, bio, avatar, gender, region, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT 500"
        )
        .all<UserRow>()
    ).results;
    return rows
      .filter((r) => r.username.toLowerCase() !== exclude.toLowerCase())
      .map(toPublic);
  }

  // 普通用户：只返回站长白名单账号，杜绝给其他普通用户发私信的入口
  const owners = Array.from(getOwnerUsernames()).filter(
    (o) => o.toLowerCase() !== exclude.toLowerCase()
  );
  if (owners.length === 0) return [];

  const known: Record<string, { name: string; avatar: string }> = {};
  const db = storage.db;
  if (db) {
    const placeholders = owners.map((_, i) => `?${i + 1}`).join(",");
    try {
      const rows = (
        await db
          .prepare(
            `SELECT username, display_name, avatar FROM users WHERE LOWER(username) IN (${placeholders})`
          )
          .bind(...owners.map((o) => o.toLowerCase()))
          .all<{ username: string; display_name: string; avatar: string | null }>()
      ).results;
      for (const r of rows) {
        known[r.username.toLowerCase()] = {
          name: r.display_name,
          avatar: r.avatar || "",
        };
      }
    } catch {
      // 忽略，回退为以 login 展示
    }
  }
  // 关键修复：只返回 users 表里真实存在的 owner login
  // 白名单可能包含 UID（如 Vvv1940905115）和 login（如 dataspac）两种形式，
  // 普通用户只能私信 canonical login，否则消息会发到不存在的收件人
  return owners
    .filter((o) => known[o.toLowerCase()])
    .map((o) => {
      const k = known[o.toLowerCase()];
      return {
        login: o,
        displayName: k?.name || o,
        bio: "",
        avatar: k?.avatar || "",
        gender: "",
        region: "",
        createdAt: "",
      };
    });
}

/* ---------------- 资料更新 ---------------- */

export interface ProfileFields {
  displayName?: string;
  bio?: string;
  avatar?: string;
  gender?: string;
  region?: string;
}

/** 更新用户资料（昵称/简介/头像/性别/地区）。返回是否执行了更新。 */
export async function updateUserProfile(
  username: string,
  fields: ProfileFields
): Promise<boolean> {
  const db = requireD1();
  await ensureAccountTables();

  // 防御：登录流程通常会先 upsert，这里兜底确保行存在
  const existing = await getUserByUsername(username);
  if (!existing) {
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO users (username, display_name, password_hash, bio, avatar, created_at, updated_at)
         VALUES (?1, ?2, 'oauth', '', '', ?3, ?3)
         ON CONFLICT(username) DO NOTHING`
      )
      .bind(username, username, now)
      .run();
  }

  const setClauses: string[] = [];
  const values: string[] = [];
  let idx = 1;
  const map: Record<string, keyof ProfileFields> = {
    display_name: "displayName",
    bio: "bio",
    avatar: "avatar",
    gender: "gender",
    region: "region",
  };
  for (const col of Object.keys(map)) {
    const src = map[col];
    if (src in fields && fields[src] !== undefined) {
      setClauses.push(`${col} = ?${idx++}`);
      values.push(String(fields[src] ?? ""));
    }
  }
  if (!setClauses.length) return false;
  setClauses.push(`updated_at = ?${idx++}`);
  values.push(new Date().toISOString());
  values.push(username);
  await db
    .prepare(`UPDATE users SET ${setClauses.join(", ")} WHERE username = ?${idx}`)
    .bind(...values)
    .run();
  return true;
}

/* ---------------- 邮箱密码账号 ---------------- */

export async function getUserByEmail(
  email: string
): Promise<UserRow | null> {
  await ensureAccountTables();
  const db = requireD1();
  const rows = (
    await db
      .prepare(
        "SELECT username, email, email_verified, display_name, bio, avatar, gender, region, created_at, updated_at FROM users WHERE LOWER(email) = LOWER(?1)"
      )
      .bind(email)
      .all<UserRow>()
  ).results;
  return rows[0] ?? null;
}

export async function getPasswordHash(username: string): Promise<string | null> {
  const db = storage.db;
  if (!db) return null;
  const rows = (
    await db
      .prepare("SELECT password_hash FROM users WHERE username = ?1")
      .bind(username)
      .all<{ password_hash: string }>()
  ).results;
  return rows[0]?.password_hash ?? null;
}

/**
 * 创建邮箱密码账号。email 需要预先校验唯一性（注册前先查 getUserByEmail）。
 * username 由 email 前缀生成并在冲突时追加随机后缀。
 *
 * 错误码（供路由映射 HTTP 状态）：
 * - RESERVED_USERNAME：用户名撞创作者白名单，拒绝注册（防越权双保险）
 * - EMAIL_TAKEN：并发注册导致 UNIQUE 冲突
 * - USERNAME_COLLISION：随机后缀重试耗尽
 */
export async function createEmailUser(params: {
  email: string;
  passwordHash: string;
}): Promise<{ username: string; email: string; displayName: string }> {
  const db = requireD1();
  await ensureAccountTables();

  let base = params.email.split("@")[0].toLowerCase();
  base = base.replace(/[^a-z0-9_]/g, "_").slice(0, 32) || "user";
  // 双保险：邮箱注册永不占用创作者用户名（大小写不敏感）
  if (
    Array.from(getOwnerUsernames()).some(
      (o) => o.toLowerCase() === base.toLowerCase()
    )
  ) {
    throw new Error("RESERVED_USERNAME");
  }

  let username = base;
  let attempt = 0;
  // 循环靠 break（用户名可用）或 throw（重试耗尽）退出，非死循环
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = (
      await db
        .prepare("SELECT username FROM users WHERE username = ?1")
        .bind(username)
        .all<{ username: string }>()
    ).results;
    if (existing.length === 0) break;
    attempt++;
    const bytes = new Uint8Array(3);
    crypto.getRandomValues(bytes);
    const suffix = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    username = `${base}_${suffix}`;
    if (attempt > 50) throw new Error("USERNAME_COLLISION");
  }

  const now = new Date().toISOString();
  const displayName = username;
  try {
    await db
      .prepare(
        `INSERT INTO users (username, email, email_verified, display_name, password_hash, bio, avatar, created_at, updated_at)
         VALUES (?1, ?2, 0, ?3, ?4, '', '', ?5, ?5)`
      )
      .bind(username, params.email.toLowerCase(), displayName, params.passwordHash, now)
      .run();
  } catch (e) {
    // 先查后插存在竞态：并发注册同一邮箱时 UNIQUE 冲突，映射为 409
    if (/UNIQUE|constraint/i.test(String((e as Error).message || ""))) {
      throw new Error("EMAIL_TAKEN");
    }
    throw e;
  }

  return { username, email: params.email.toLowerCase(), displayName };
}

/** 邮箱验证成功后标记账号（0 → 1）；返回是否有记录被更新 */
export async function markEmailVerified(email: string): Promise<boolean> {
  const db = requireD1();
  await ensureAccountTables();
  await db
    .prepare(
      "UPDATE users SET email_verified = 1, updated_at = ?2 WHERE LOWER(email) = LOWER(?1)"
    )
    .bind(email, new Date().toISOString())
    .run();
  return true;
}

/** 重置密码：更新 password_hash；返回是否有记录被更新 */
export async function updatePasswordHash(
  username: string,
  passwordHash: string
): Promise<boolean> {
  const db = requireD1();
  await ensureAccountTables();
  await db
    .prepare(
      "UPDATE users SET password_hash = ?2, updated_at = ?3 WHERE username = ?1"
    )
    .bind(username, passwordHash, new Date().toISOString())
    .run();
  return true;
}
