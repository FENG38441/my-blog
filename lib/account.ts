/**
 * 账号体系（密码注册/登录）数据层
 * -------------------------------------------------------
 * - 仅支持 D1（生产）。本地 dev 未配置 D1 时 API 返回明确错误。
 * - 密码哈希：PBKDF2-SHA256（WebCrypto，Edge 兼容）。
 * - 会话复用 lib/auth 的 myblog_visitor 签名 Cookie，provider = "password"。
 * - 首次调用时自动建表（ensureAccountTables），无需手动迁移。
 */

import { randomHex } from "@/lib/auth";
import { storage, type D1DatabaseLike } from "@/lib/db";
import { getOwnerUsernames } from "@/lib/auth";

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
            created_at    TEXT NOT NULL,
            updated_at    TEXT NOT NULL
          )`
        )
        .run();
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

/* ---------------- 密码哈希（PBKDF2-SHA256） ---------------- */

const PBKDF2_ITERATIONS = 100_000;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomHex(16);
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 10_000_000)
    return false;
  const hash = await pbkdf2(password, parts[2], iterations);
  return timingSafeEqual(hash, parts[3]);
}

async function pbkdf2(
  password: string,
  saltHex: string,
  iterations: number
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const salt = hexToBytes(saltHex);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ---------------- 用户校验 ---------------- */

/** 登录名：3-20 位字母/数字/下划线/连字符，字母开头 */
export const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/;

export interface UserRow {
  username: string;
  display_name: string;
  password_hash: string;
  bio: string;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  login: string;
  displayName: string;
  bio: string;
  createdAt: string;
}

function toPublic(r: UserRow): PublicUser {
  return {
    login: r.username,
    displayName: r.display_name,
    bio: r.bio ?? "",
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
        "SELECT username, display_name, password_hash, bio, created_at, updated_at FROM users WHERE username = ?1"
      )
      .bind(username)
      .all<UserRow>()
  ).results;
  return rows[0] ?? null;
}

export async function createUser(input: {
  username: string;
  displayName: string;
  passwordHash: string;
}): Promise<UserRow> {
  const db = requireD1();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO users (username, display_name, password_hash, bio, created_at, updated_at)
       VALUES (?1, ?2, ?3, '', ?4, ?4)`
    )
    .bind(input.username, input.displayName, input.passwordHash, now)
    .run();
  const row = await getUserByUsername(input.username);
  if (!row) throw new Error("USER_CREATE_FAILED");
  return row;
}

export async function updateUserProfile(
  username: string,
  patch: { displayName?: string; bio?: string }
): Promise<PublicUser | null> {
  const db = requireD1();
  const sets: string[] = [];
  const values: unknown[] = [];
  if (patch.displayName !== undefined) {
    sets.push("display_name = ?");
    values.push(patch.displayName);
  }
  if (patch.bio !== undefined) {
    sets.push("bio = ?");
    values.push(patch.bio);
  }
  if (sets.length === 0) {
    const row = await getUserByUsername(username);
    return row ? toPublic(row) : null;
  }
  sets.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(username);
  await db
    .prepare(`UPDATE users SET ${sets.join(", ")} WHERE username = ?`)
    .bind(...values)
    .run();
  const row = await getUserByUsername(username);
  return row ? toPublic(row) : null;
}

/** 私信收件人是否有效：已注册用户 或 站长（白名单 GitHub/Gitee 登录名） */
export async function isKnownIdentity(login: string): Promise<boolean> {
  if (getOwnerUsernames().has(login)) return true;
  return !!(await getUserByUsername(login));
}

/** 供「新私信」选择器：全部可选联系人（排除自己） */
export async function listContacts(exclude: string): Promise<PublicUser[]> {
  const db = requireD1();
  const rows = (
    await db
      .prepare(
        "SELECT username, display_name, password_hash, bio, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT 200"
      )
      .all<UserRow>()
  ).results;
  const out = rows
    .filter((r) => r.username.toLowerCase() !== exclude.toLowerCase())
    .map(toPublic);
  for (const owner of getOwnerUsernames()) {
    if (owner.toLowerCase() === exclude.toLowerCase()) continue;
    if (out.some((u) => u.login.toLowerCase() === owner.toLowerCase())) continue;
    out.push({ login: owner, displayName: owner, bio: "", createdAt: "" });
  }
  return out;
}
