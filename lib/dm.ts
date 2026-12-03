/**
 * 私信数据层（D1）
 * -------------------------------------------------------
 * - 会话双方以 login 标识（OAuth login 或 users.username，共享命名空间）。
 * - 未读：recipient = 我 且 read_at IS NULL；打开会话时批量标记已读。
 * - 会话列表在应用层聚合（个人博客量级，单次拉 500 条足够）。
 */

import { randomHex } from "@/lib/auth";
import { getOwnerUsernames } from "@/lib/auth";
import { ensureAccountTables, requireD1 } from "@/lib/account";

export interface DmMessage {
  id: string;
  sender: string;
  recipient: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

export interface Conversation {
  /** 对方 login */
  user: string;
  /** 对方显示名 */
  name: string;
  /** 对方头像 URL（无则回退首字母头像） */
  avatar: string;
  lastMessage: string;
  lastAt: string;
  unread: number;
  /** 最后一条是否为自己发出 */
  outgoing: boolean;
}

interface DmRow {
  id: string;
  sender: string;
  recipient: string;
  content: string;
  read_at: string | null;
  created_at: string;
}

function rowToMessage(r: DmRow): DmMessage {
  return {
    id: r.id,
    sender: r.sender,
    recipient: r.recipient,
    content: r.content,
    readAt: r.read_at,
    createdAt: r.created_at,
  };
}

interface PeerProfile {
  name: string;
  avatar: string;
}

/** 对方资料：users 表优先（OAuth 登录时已同步），站长白名单回退为 login 本身 */
async function resolveProfiles(
  logins: string[]
): Promise<Record<string, PeerProfile>> {
  const unique = Array.from(new Set(logins.map((l) => l.toLowerCase())));
  if (unique.length === 0) return {};
  const db = requireD1();
  const placeholders = unique.map((_, i) => `?${i + 1}`).join(",");
  const rows = (
    await db
      .prepare(
        `SELECT username, display_name, avatar FROM users WHERE LOWER(username) IN (${placeholders})`
      )
      .bind(...unique)
      .all<{ username: string; display_name: string; avatar: string | null }>()
  ).results;
  const map: Record<string, PeerProfile> = {};
  for (const r of rows) {
    map[r.username.toLowerCase()] = {
      name: r.display_name,
      avatar: r.avatar || "",
    };
  }
  for (const l of unique) {
    if (!map[l]) map[l] = { name: l, avatar: "" }; // 站长或无资料身份：直接显示 login
  }
  return map;
}

/** 发送私信 */
export async function sendDm(
  from: string,
  to: string,
  content: string
): Promise<DmMessage> {
  await ensureAccountTables();
  const db = requireD1();
  const msg: DmMessage = {
    id: randomHex(8),
    sender: from,
    recipient: to,
    content,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  await db
    .prepare(
      `INSERT INTO dm_messages (id, sender, recipient, content, read_at, created_at)
       VALUES (?1, ?2, ?3, ?4, NULL, ?5)`
    )
    .bind(msg.id, msg.sender, msg.recipient, msg.content, msg.createdAt)
    .run();
  return msg;
}

/** 会话列表（最近在前），附带对方显示名 */
export async function listConversations(me: string): Promise<Conversation[]> {
  await ensureAccountTables();
  const db = requireD1();
  const meLower = me.toLowerCase();
  const rows = (
    await db
      .prepare(
        `SELECT id, sender, recipient, content, read_at, created_at
         FROM dm_messages
         WHERE LOWER(sender) = ?1 OR LOWER(recipient) = ?1
         ORDER BY created_at DESC
         LIMIT 500`
      )
      .bind(meLower)
      .all<DmRow>()
  ).results;

  const byPeer = new Map<string, { last: DmRow; unread: number }>();
  for (const r of rows) {
    const peer = r.sender.toLowerCase() === meLower ? r.recipient : r.sender;
    const key = peer.toLowerCase();
    const entry = byPeer.get(key);
    if (!entry) {
      byPeer.set(key, {
        last: r,
        unread:
          r.recipient.toLowerCase() === meLower && !r.read_at ? 1 : 0,
      });
    } else if (r.recipient.toLowerCase() === meLower && !r.read_at) {
      entry.unread += 1;
    }
  }

  const profiles = await resolveProfiles(Array.from(byPeer.keys()));
  return Array.from(byPeer.entries())
    .map(([key, { last, unread }]) => ({
      user: last.sender.toLowerCase() === meLower ? last.recipient : last.sender,
      name: profiles[key]?.name ?? key,
      avatar: profiles[key]?.avatar ?? "",
      lastMessage: last.content,
      lastAt: last.created_at,
      unread,
      outgoing: last.sender.toLowerCase() === meLower,
    }))
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

/** 与某人的完整对话（时间正序）；同时把对方发来的未读消息标记为已读 */
export async function getThread(
  me: string,
  other: string
): Promise<DmMessage[]> {
  await ensureAccountTables();
  const db = requireD1();
  const rows = (
    await db
      .prepare(
        `SELECT id, sender, recipient, content, read_at, created_at
         FROM dm_messages
         WHERE (LOWER(sender) = ?1 AND LOWER(recipient) = ?2)
            OR (LOWER(sender) = ?2 AND LOWER(recipient) = ?1)
         ORDER BY created_at ASC
         LIMIT 300`
      )
      .bind(me.toLowerCase(), other.toLowerCase())
      .all<DmRow>()
  ).results;

  const unreadIds = rows
    .filter(
      (r) =>
        r.recipient.toLowerCase() === me.toLowerCase() &&
        !r.read_at
    )
    .map((r) => r.id);
  if (unreadIds.length > 0) {
    const placeholders = unreadIds.map((_, i) => `?${i + 2}`).join(",");
    await db
      .prepare(
        `UPDATE dm_messages SET read_at = ?1 WHERE id IN (${placeholders})`
      )
      .bind(new Date().toISOString(), ...unreadIds)
      .run();
  }
  return rows.map(rowToMessage);
}

/** 全站未读私信总数（导航栏红点） */
export async function unreadTotal(me: string): Promise<number> {
  await ensureAccountTables();
  const db = requireD1();
  const rows = (
    await db
      .prepare(
        "SELECT COUNT(*) AS n FROM dm_messages WHERE LOWER(recipient) = ?1 AND read_at IS NULL"
      )
      .bind(me.toLowerCase())
      .all<{ n: number }>()
  ).results;
  return rows[0]?.n ?? 0;
}

/** 删除单条消息（发送者或接收者都可删）；返回影响行数 */
export async function deleteMessage(me: string, messageId: string): Promise<number> {
  await ensureAccountTables();
  const db = requireD1();
  const res = await db
    .prepare(
      `DELETE FROM dm_messages
       WHERE id = ?1 AND (LOWER(sender) = LOWER(?2) OR LOWER(recipient) = LOWER(?2))`
    )
    .bind(messageId, me)
    .run();
  return (res as { changes?: number }).changes ?? 0;
}

/** 清理与某人的全部对话（双方都可清，只清自己可见的）；返回影响行数 */
export async function clearConversation(me: string, other: string): Promise<number> {
  await ensureAccountTables();
  const db = requireD1();
  const res = await db
    .prepare(
      `DELETE FROM dm_messages
       WHERE (LOWER(sender) = LOWER(?1) AND LOWER(recipient) = LOWER(?2))
          OR (LOWER(sender) = LOWER(?2) AND LOWER(recipient) = LOWER(?1))`
    )
    .bind(me, other)
    .run();
  return (res as { changes?: number }).changes ?? 0;
}

/** 站长 login 集合（发送校验 / 联系人列表用） */
export function ownerLogins(): string[] {
  return Array.from(getOwnerUsernames());
}
