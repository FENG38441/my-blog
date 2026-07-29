import fs from "fs";
import path from "path";
import { storage } from "@/lib/db";

export interface Comment {
  id: string;
  login: string;
  name: string;
  avatar: string;
  content: string;
  date: string;
}

interface WorkEngagement {
  likes: string[]; // 点赞用户的 GitHub login（唯一）
  comments: Comment[];
}

type EngagementStore = Record<string, WorkEngagement>;

const FILE = path.join(process.cwd(), "data", "engagement.json");

/* ---------------- 本地 JSON ---------------- */

function readLocal(): EngagementStore {
  try {
    if (!fs.existsSync(FILE)) return {};
    const raw = JSON.parse(fs.readFileSync(FILE, "utf-8"));
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function writeLocal(store: EngagementStore) {
  const dir = path.dirname(FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store, null, 2), "utf-8");
}

function ensureLocal(store: EngagementStore, workId: string): WorkEngagement {
  if (!store[workId]) store[workId] = { likes: [], comments: [] };
  return store[workId];
}

/* ---------------- 点赞 ---------------- */

/** 切换点赞状态，双写 D1 + 本地 JSON */
export function toggleLike(
  workId: string,
  login: string
): { count: number; liked: boolean } {
  const store = readLocal();
  const eng = ensureLocal(store, workId);
  const idx = eng.likes.indexOf(login);
  if (idx >= 0) eng.likes.splice(idx, 1);
  else eng.likes.push(login);
  writeLocal(store);
  void toggleLikeD1(workId, login, idx < 0).catch((e) =>
    console.warn("[D1] toggleLike 失败：", e)
  );
  return { count: eng.likes.length, liked: idx < 0 };
}

async function toggleLikeD1(workId: string, login: string, liked: boolean) {
  if (!storage.useD1) return;
  const db = storage.db!;
  if (liked) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO likes(work_id,login,created_at) VALUES (?1,?2,?3)"
      )
      .bind(workId, login, new Date().toISOString())
      .run();
  } else {
    await db
      .prepare("DELETE FROM likes WHERE work_id = ?1 AND login = ?2")
      .bind(workId, login)
      .run();
  }
}

/** 获取点赞数量和当前用户是否点赞 */
export function getLikeInfo(
  workId: string,
  login?: string
): { count: number; liked: boolean } {
  const eng = readLocal()[workId];
  if (!eng) return { count: 0, liked: false };
  return {
    count: eng.likes.length,
    liked: !!login && eng.likes.includes(login),
  };
}

/* ---------------- 评论 ---------------- */

/** 获取评论列表（倒序）*/
export function getComments(workId: string): Comment[] {
  const eng = readLocal()[workId];
  return eng ? eng.comments.slice().reverse() : [];
}

/** 新增评论（双写）*/
export function addComment(
  workId: string,
  comment: Omit<Comment, "id" | "date">
): Comment {
  const store = readLocal();
  const eng = ensureLocal(store, workId);
  const full: Comment = {
    ...comment,
    id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString().slice(0, 10),
  };
  eng.comments.push(full);
  writeLocal(store);
  void addCommentD1(workId, full).catch((e) =>
    console.warn("[D1] addComment 失败：", e)
  );
  return full;
}

async function addCommentD1(workId: string, c: Comment) {
  if (!storage.useD1) return;
  const db = storage.db!;
  const createdAt = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO comments (id,work_id,login,name,avatar,content,created_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7)`
    )
    .bind(c.id, workId, c.login, c.name, c.avatar, c.content, createdAt)
    .run();
}
