/**
 * 用户资料数据层（私信联系人 / 资料展示）
 * -------------------------------------------------------
 * - 仅支持 D1（生产）。本地 dev 未配置 D1 时相关功能不可用。
 * - 登录方式为 GitHub/Gitee OAuth；users 表保留存量密码账号数据，
 *   供私信收件人校验与联系人列表使用（不再新增密码注册）。
 * - 首次调用时自动建表（ensureAccountTables），无需手动迁移。
 */

import { storage, type D1DatabaseLike } from "@/lib/db";
import { getOwnerUsernames } from "@/lib/auth";
import { YOUTUBE_CHANNEL_AVATAR } from "@/lib/site";

/* ---------------- 建表（每 isolate 只跑一次） ---------------- */

let ensurePromise: Promise<void> | null = null;

export async function ensureAccountTables(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      const db = storage.db;
      if (!db) return;
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS users (
            username      TEXT PRIMARY KEY COLLATE NOCASE,
            display_name  TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            bio           TEXT DEFAULT '',
            avatar        TEXT DEFAULT '',
            created_at    TEXT NOT NULL,
            updated_at    TEXT NOT NULL
          )`
        )
        .run();
      // 存量表补 avatar 列（已存在时报错忽略）
      try {
        await db
          .prepare("ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT ''")
          .run();
      } catch {
        // 列已存在
      }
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
    })().catch((e) => {
      // 失败时重置，下次调用重试
      ensurePromise = null;
      throw e;
    });
  }
  return ensurePromise;
}

/* ---------------- 用户查询 ---------------- */

export interface UserRow {
  username: string;
  display_name: string;
  bio: string;
  avatar: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  login: string;
  displayName: string;
  bio: string;
  avatar: string;
  createdAt: string;
}

function toPublic(r: UserRow): PublicUser {
  return {
    login: r.username,
    displayName: r.display_name,
    bio: r.bio ?? "",
    avatar: r.avatar || "",
    createdAt: r.created_at,
  };
}

export function requireD1(): D1DatabaseLike {
  const db = storage.db;
  if (!db) throw new Error("D1_UNAVAILABLE");
  return db;
}

export async function getUserByUsername(
  username: string
): Promise<UserRow | null> {
  const db = requireD1();
  const rows = (
    await db
      .prepare(
        "SELECT username, display_name, bio, avatar, created_at, updated_at FROM users WHERE username = ?1"
      )
      .bind(username)
      .all<UserRow>()
  ).results;
  return rows[0] ?? null;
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

/** 私信收件人是否有效：已注册用户 或 站长（白名单 GitHub/Gitee 登录名） */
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
  // 站长（创作者）：列出全体注册用户，便于回复粉丝
  if (isOwner) {
    const db = requireD1();
    const rows = (
      await db
        .prepare(
          "SELECT username, display_name, bio, avatar, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT 500"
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
  return owners.map((o) => {
    const k = known[o.toLowerCase()];
    return {
      login: o,
      displayName: k?.name || o,
      bio: "",
      avatar: k?.avatar || "",
      createdAt: "",
    };
  });
}
