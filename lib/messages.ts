import { randomHex } from "@/lib/auth";
import { storage } from "@/lib/db";

function getProjectRoot(): string {
  try {
    if (typeof process !== "undefined" && process.versions?.node) {
      return process.cwd();
    }
  } catch {
    // swallow: process.cwd() unavailable in non-Node runtimes (Edge/Browser); fall through to "."
  }
  return ".";
}

const FILE = getProjectRoot().replace(/\\/g, "/") + "/data/messages.json";

/* ---------------- 路径工具（Edge 兼容） ---------------- */

function dirname(p: string): string {
  const i = p.lastIndexOf("/");
  return i === -1 ? "." : p.slice(0, i);
}

/* ---------------- 懒加载 Node.js 模块 ---------------- */

function getNodeFS(): typeof import("fs") | null {
  if (typeof process !== "undefined" && process.versions?.node) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return eval("require")("fs");
    } catch {
      return null;
    }
  }
  return null;
}

export interface Message {
  id: string;
  /** user = 访客留言；creator = 站长的回复 */
  role: "user" | "creator";
  /** 当 role=creator 时，可选指向被回复的访客留言 id（用于对话聚合） */
  parentId?: string;
  nick: string;
  contact?: string;
  email?: string;
  content: string;
  /** 提交时是否同步发送邮件 */
  syncedEmail: boolean;
  createdAt: string;
}

/* ---------------- 本地 JSON ---------------- */

function readAllLocal(): Message[] {
  try {
    const fs = getNodeFS();
    if (!fs) return [];
    if (!fs.existsSync(FILE)) return [];
    const raw = fs.readFileSync(FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Message[]) : [];
  } catch {
    return [];
  }
}

function writeAllLocal(list: Message[]) {
  try {
    const fs = getNodeFS();
    if (!fs) return;
    const dir = dirname(FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {
    // workerd 沙箱文件系统不可写：本地 JSON 同步失败时静默忽略，数据以 D1 为准
  }
}

/* ---------------- D1 读写 ---------------- */

async function readAllD1(): Promise<Message[]> {
  const db = storage.db!;
  const rows = (
    await db
      .prepare("SELECT * FROM messages ORDER BY created_at ASC")
      .all<{
        id: string;
        role: "user" | "creator";
        parent_id: string | null;
        nick: string;
        contact: string;
        email: string;
        content: string;
        synced_email: number;
        created_at: string;
      }>()
  ).results;
  return rows.map((r) => ({
    id: r.id,
    role: r.role,
    parentId: r.parent_id ?? undefined,
    nick: r.nick,
    contact: r.contact ?? undefined,
    email: r.email ?? undefined,
    content: r.content,
    syncedEmail: r.synced_email === 1,
    createdAt: r.created_at,
  }));
}

/** 读取全部留言，按时间正序返回（先试 D1，再本地 JSON） */
export async function getMessages(): Promise<Message[]> {
  if (storage.useD1) {
    try {
      return await readAllD1();
    } catch (e) {
      console.warn("[D1] messages 读取失败，回落到本地 JSON：", e);
    }
  }
  return readAllLocal().sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** 新增一条留言或回复，自动补充 id 与时间戳（D1 环境写 D1，本地环境写 JSON） */
export async function addMessage(
  input: Omit<Message, "id" | "createdAt">
): Promise<Message> {
  const msg: Message = {
    id: randomHex(8),
    createdAt: new Date().toISOString(),
    ...input,
  };
  if (storage.useD1) {
    try {
      await addMessageD1(msg);
    } catch (e) {
      console.warn("[D1] addMessage 失败：", e);
    }
    return msg;
  }
  const list = readAllLocal();
  list.push(msg);
  writeAllLocal(list);
  return msg;
}

async function addMessageD1(msg: Message) {
  if (!storage.useD1) return;
  const db = storage.db!;
  await db
    .prepare(
      `INSERT INTO messages (id,role,parent_id,nick,contact,email,content,synced_email,created_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`
    )
    .bind(
      msg.id,
      msg.role,
      msg.parentId ?? null,
      msg.nick,
      msg.contact ?? "",
      msg.email ?? "",
      msg.content,
      msg.syncedEmail ? 1 : 0,
      msg.createdAt
    )
    .run();
}

/** 删除一条留言（D1 环境操作 D1，本地环境操作 JSON） */
export async function deleteMessage(
  id: string,
  withReplies = true
): Promise<boolean> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const found = (
        await db
          .prepare("SELECT id FROM messages WHERE id = ?1")
          .bind(id)
          .all<{ id: string }>()
      ).results;
      if (!found.length) return false;
      if (withReplies) {
        await db
          .prepare("DELETE FROM messages WHERE id = ?1 OR parent_id = ?1")
          .bind(id)
          .run();
      } else {
        await db.prepare("DELETE FROM messages WHERE id = ?1").bind(id).run();
      }
      return true;
    } catch (e) {
      console.warn("[D1] deleteMessage 失败：", e);
      return false;
    }
  }
  const list = readAllLocal();
  const target = list.find((m) => m.id === id);
  if (!target) return false;
  const next = list.filter((m) => {
    if (m.id === id) return false;
    if (withReplies && m.parentId === id) return false;
    return true;
  });
  writeAllLocal(next);
  return true;
}
