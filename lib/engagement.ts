import { storage } from "@/lib/db";

// Node.js built-ins - only available in Node.js runtime, not in Edge/Workers
let _fs: typeof import("fs") | null = null;
let _path: typeof import("path") | null = null;
function ensureNodeModules() {
  if (_fs && _path) return true;
  try {
    if (typeof process !== "undefined" && process.versions?.node) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      _fs = eval("require")("fs");
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      _path = eval("require")("path");
      return true;
    }
  } catch {
    // swallow: non-Node runtime (Edge/Browser) lacks these modules, fall through gracefully
  }
  return false;
}
function getFs() { ensureNodeModules(); return _fs; }
function getPath() { ensureNodeModules(); return _path; }
function getProjectRoot(): string {
  try {
    if (typeof process !== "undefined" && process.versions?.node) {
      return process.cwd();
    }
  } catch {
    // swallow: process.cwd() unavailable in non-Node runtimes; fall through to "."
  }
  return ".";
}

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

function getFilePath() {
  return getPath()!.join(getProjectRoot(), "data", "engagement.json");
}

/* ---------------- 本地 JSON ---------------- */

function readLocal(): EngagementStore {
  if (!ensureNodeModules()) return {};
  try {
    if (!(getFs()?.existsSync(getFilePath()) ?? false)) return {};
    const raw = JSON.parse(getFs()!.readFileSync(getFilePath(), "utf-8"));
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function writeLocal(store: EngagementStore) {
  try {
    if (!ensureNodeModules()) return;
    const fp = getFilePath();
    const dir = getPath()!.dirname(fp);
    if (!(getFs()?.existsSync(dir) ?? false)) getFs()?.mkdirSync(dir, { recursive: true });
    getFs()!.writeFileSync(fp, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // workerd 沙箱文件系统不可写：本地 JSON 同步失败时静默忽略，数据以 D1 为准
  }
}

function ensureLocal(store: EngagementStore, workId: string): WorkEngagement {
  if (!store[workId]) store[workId] = { likes: [], comments: [] };
  return store[workId];
}

/* ---------------- 点赞（异步 D1-aware 版本，供 API Route 使用） ---------------- */

/** 切换点赞状态（D1 环境操作 D1，本地环境操作 JSON） */
export async function toggleLikeAsync(
  workId: string,
  login: string
): Promise<{ count: number; liked: boolean }> {
  if (storage.useD1) {
    const db = storage.db!;
    const existing = (
      await db
        .prepare("SELECT login FROM likes WHERE work_id = ?1 AND login = ?2")
        .bind(workId, login)
        .all<{ login: string }>()
    ).results;
    const liked = existing.length === 0;
    if (liked) {
      await db
        .prepare("INSERT OR IGNORE INTO likes(work_id,login,created_at) VALUES (?1,?2,?3)")
        .bind(workId, login, new Date().toISOString())
        .run();
    } else {
      await db
        .prepare("DELETE FROM likes WHERE work_id = ?1 AND login = ?2")
        .bind(workId, login)
        .run();
    }
    const rows = (
      await db
        .prepare("SELECT login FROM likes WHERE work_id = ?1")
        .bind(workId)
        .all<{ login: string }>()
    ).results;
    return { count: rows.length, liked };
  }
  return toggleLike(workId, login);
}

/** 获取点赞数量和当前用户是否点赞（D1 环境读 D1） */
export async function getLikeInfoAsync(
  workId: string,
  login?: string
): Promise<{ count: number; liked: boolean }> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const rows = (
        await db
          .prepare("SELECT login FROM likes WHERE work_id = ?1")
          .bind(workId)
          .all<{ login: string }>()
      ).results;
      return {
        count: rows.length,
        liked: !!login && rows.some((r) => r.login === login),
      };
    } catch (e) {
      console.warn("[D1] getLikeInfo 失败：", e);
    }
  }
  return getLikeInfo(workId, login);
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

/** 获取评论列表（倒序，D1 环境读 D1） */
export async function getCommentsAsync(workId: string): Promise<Comment[]> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const rows = (
        await db
          .prepare("SELECT * FROM comments WHERE work_id = ?1 ORDER BY created_at ASC")
          .bind(workId)
          .all<{
            id: string;
            login: string;
            name: string;
            avatar: string;
            content: string;
            created_at: string;
          }>()
      ).results;
      return rows
        .map((r) => ({
          id: r.id,
          login: r.login,
          name: r.name,
          avatar: r.avatar,
          content: r.content,
          date: r.created_at.slice(0, 10),
        }))
        .reverse();
    } catch (e) {
      console.warn("[D1] getComments 失败：", e);
    }
  }
  return getComments(workId);
}

/** 获取评论列表（倒序）*/
export function getComments(workId: string): Comment[] {
  const eng = readLocal()[workId];
  return eng ? eng.comments.slice().reverse() : [];
}

/** 新增评论（D1 环境写 D1，本地环境写 JSON） */
export async function addCommentAsync(
  workId: string,
  comment: Omit<Comment, "id" | "date">
): Promise<Comment> {
  const full: Comment = {
    ...comment,
    id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString().slice(0, 10),
  };
  if (storage.useD1) {
    const db = storage.db!;
    await db
      .prepare(
        `INSERT INTO comments (id,work_id,login,name,avatar,content,created_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7)`
      )
      .bind(
        full.id,
        workId,
        full.login,
        full.name,
        full.avatar,
        full.content,
        new Date().toISOString()
      )
      .run();
    return full;
  }
  return addComment(workId, comment);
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
