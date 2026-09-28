import { storage } from "@/lib/db";
import { getVideosAsync, getArticles, getUserWorksAsync } from "@/lib/data";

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
  views?: number; // 浏览次数（匿名计数）
}

type EngagementStore = Record<string, WorkEngagement>;

/* ---------------- 本站关注者（本地 JSON 回退） ---------------- */

interface Follower {
  login: string;
  name: string;
  avatar: string;
  createdAt: string;
}

function getFollowsFilePath() {
  return getPath()!.join(getProjectRoot(), "data", "follows.json");
}

function readFollowsLocal(): Follower[] {
  if (!ensureNodeModules()) return [];
  try {
    if (!(getFs()?.existsSync(getFollowsFilePath()) ?? false)) return [];
    const raw = JSON.parse(getFs()!.readFileSync(getFollowsFilePath(), "utf-8"));
    return Array.isArray(raw?.followers) ? raw.followers : [];
  } catch {
    return [];
  }
}

function writeFollowsLocal(followers: Follower[]) {
  try {
    if (!ensureNodeModules()) return;
    const fp = getFollowsFilePath();
    const dir = getPath()!.dirname(fp);
    if (!(getFs()?.existsSync(dir) ?? false)) getFs()?.mkdirSync(dir, { recursive: true });
    getFs()!.writeFileSync(fp, JSON.stringify({ followers }, null, 2), "utf-8");
  } catch {
    // workerd 沙箱不可写：以 D1 为准
  }
}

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
  if (!store[workId]) store[workId] = { likes: [], comments: [], views: 0 };
  if (typeof store[workId].views !== "number") store[workId].views = 0;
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
    id: `c-${Date.now().toString(36)}-${globalThis.crypto.randomUUID().slice(0, 8)}`,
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
    id: `c-${Date.now().toString(36)}-${globalThis.crypto.randomUUID().slice(0, 8)}`,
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

/* ---------------- 浏览次数 ---------------- */

/** 记录一次浏览（D1 环境写 work_views 表，本地环境写 JSON） */
export async function recordViewAsync(workId: string): Promise<number> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      await db
        .prepare(
          `INSERT INTO work_views(work_id,count,updated_at) VALUES (?1,1,?2)
           ON CONFLICT(work_id) DO UPDATE SET count = count + 1, updated_at = ?2`
        )
        .bind(workId, new Date().toISOString())
        .run();
      const rows = (
        await db
          .prepare("SELECT count FROM work_views WHERE work_id = ?1")
          .bind(workId)
          .all<{ count: number }>()
      ).results;
      return rows[0]?.count ?? 0;
    } catch (e) {
      console.warn("[D1] recordView 失败：", e);
      return 0;
    }
  }
  const store = readLocal();
  const eng = ensureLocal(store, workId);
  eng.views = (eng.views ?? 0) + 1;
  writeLocal(store);
  return eng.views ?? 0;
}

/** 获取单个作品浏览次数 */
export async function getWorkViewsAsync(workId: string): Promise<number> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const rows = (
        await db
          .prepare("SELECT count FROM work_views WHERE work_id = ?1")
          .bind(workId)
          .all<{ count: number }>()
      ).results;
      return rows[0]?.count ?? 0;
    } catch (e) {
      console.warn("[D1] getWorkViews 失败：", e);
    }
  }
  return readLocal()[workId]?.views ?? 0;
}

export interface WorkStats {
  views: number;
  likes: number;
  comments: number;
}

/** 全站作品互动统计（卡片批量展示用）：workId → { views, likes, comments } */
export async function getAllWorkStatsAsync(): Promise<Record<string, WorkStats>> {
  const result: Record<string, WorkStats> = {};
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const views = (
        await db.prepare("SELECT work_id, count FROM work_views").all<{ work_id: string; count: number }>()
      ).results;
      const likes = (
        await db.prepare("SELECT work_id, COUNT(*) AS n FROM likes GROUP BY work_id").all<{ work_id: string; n: number }>()
      ).results;
      const comments = (
        await db.prepare("SELECT work_id, COUNT(*) AS n FROM comments GROUP BY work_id").all<{ work_id: string; n: number }>()
      ).results;
      for (const v of views) result[v.work_id] = { views: v.count, likes: 0, comments: 0 };
      for (const l of likes) {
        result[l.work_id] = result[l.work_id] ?? { views: 0, likes: 0, comments: 0 };
        result[l.work_id].likes = l.n;
      }
      for (const c of comments) {
        result[c.work_id] = result[c.work_id] ?? { views: 0, likes: 0, comments: 0 };
        result[c.work_id].comments = c.n;
      }
      return result;
    } catch (e) {
      console.warn("[D1] getAllWorkStats 失败：", e);
    }
  }
  const store = readLocal();
  for (const [workId, eng] of Object.entries(store)) {
    result[workId] = {
      views: eng.views ?? 0,
      likes: eng.likes.length,
      comments: eng.comments.length,
    };
  }
  return result;
}

/* ---------------- 本站关注者 ---------------- */

export interface FollowInfo {
  count: number;
  following: boolean;
}

/** 获取关注者数量 + 当前用户是否已关注 */
export async function getFollowInfoAsync(login?: string): Promise<FollowInfo> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const rows = (
        await db.prepare("SELECT login FROM follows").all<{ login: string }>()
      ).results;
      return {
        count: rows.length,
        following: !!login && rows.some((r) => r.login === login),
      };
    } catch (e) {
      console.warn("[D1] getFollowInfo 失败：", e);
    }
  }
  const followers = readFollowsLocal();
  return {
    count: followers.length,
    following: !!login && followers.some((f) => f.login === login),
  };
}

export interface FollowerPublic {
  login: string;
  name: string;
  avatar: string;
}

/** 获取关注者公开列表（最新在前，最多 limit 条），头像墙展示用 */
export async function getFollowersListAsync(limit = 24): Promise<FollowerPublic[]> {
  if (storage.useD1) {
    try {
      const rows = (
        await storage.db!
          .prepare("SELECT login, name, avatar FROM follows ORDER BY created_at DESC LIMIT ?1")
          .bind(limit)
          .all<{ login: string; name: string; avatar: string }>()
      ).results;
      return rows;
    } catch (e) {
      console.warn("[D1] getFollowersList 失败：", e);
    }
  }
  return readFollowsLocal()
    .slice()
    .reverse()
    .slice(0, limit)
    .map(({ login, name, avatar }) => ({ login, name, avatar }));
}

/** 切换关注状态（已关注 → 取消关注；未关注 → 关注） */
export async function toggleFollowAsync(
  login: string,
  name: string,
  avatar: string
): Promise<FollowInfo> {
  if (storage.useD1) {
    const db = storage.db!;
    const existing = (
      await db.prepare("SELECT login FROM follows WHERE login = ?1").bind(login).all<{ login: string }>()
    ).results;
    if (existing.length === 0) {
      await db
        .prepare("INSERT OR IGNORE INTO follows(login,name,avatar,created_at) VALUES (?1,?2,?3,?4)")
        .bind(login, name, avatar, new Date().toISOString())
        .run();
    } else {
      await db.prepare("DELETE FROM follows WHERE login = ?1").bind(login).run();
    }
    return getFollowInfoAsync(login);
  }
  let followers = readFollowsLocal();
  const idx = followers.findIndex((f) => f.login === login);
  if (idx >= 0) followers.splice(idx, 1);
  else
    followers = [
      ...followers,
      { login, name, avatar, createdAt: new Date().toISOString() },
    ];
  writeFollowsLocal(followers);
  return {
    count: followers.length,
    following: followers.some((f) => f.login === login),
  };
}

/* ---------------- 最新评论（跨作品） ---------------- */

export interface LatestComment extends Comment {
  workId: string;
  workTitle: string;
  workType: "video" | "article";
  workSlug: string | null;
  /** 评论所属作品的前台链接 */
  href: string;
}

/** 获取全站最新评论（带作品信息，供首页展示） */
export async function getLatestCommentsAsync(limit = 5): Promise<LatestComment[]> {
  if (storage.useD1) {
    try {
      const db = storage.db!;
      const rows = (
        await db
          .prepare(
            `SELECT c.id, c.work_id, c.login, c.name, c.avatar, c.content, c.created_at,
                    w.title AS work_title, w.type AS work_type, w.slug AS work_slug
             FROM comments c JOIN works w ON w.id = c.work_id
             WHERE w.status = 'published'
             ORDER BY c.created_at DESC LIMIT ?1`
          )
          .bind(limit)
          .all<{
            id: string;
            work_id: string;
            login: string;
            name: string;
            avatar: string;
            content: string;
            created_at: string;
            work_title: string;
            work_type: string;
            work_slug: string | null;
          }>()
      ).results;
      return rows.map((r) => ({
        id: r.id,
        login: r.login,
        name: r.name,
        avatar: r.avatar,
        content: r.content,
        date: r.created_at.slice(0, 10),
        workId: r.work_id,
        workTitle: r.work_title,
        workType: (r.work_type === "article" ? "article" : "video") as "video" | "article",
        workSlug: r.work_slug,
        href:
          r.work_type === "article" && r.work_slug
            ? `/works/articles/${r.work_slug}`
            : `/videos/${r.work_id}`,
      }));
    } catch (e) {
      console.warn("[D1] getLatestComments 失败：", e);
      return [];
    }
  }
  // 本地 JSON 回退：从 engagement + lib/data 组装
  const store = readLocal();
  const [videos, articles] = await Promise.all([
    getVideosAsync(),
    Promise.resolve(getArticles()),
  ]);
  const titleOf = new Map<string, { title: string; type: "video" | "article"; slug: string | null }>();
  for (const v of videos) titleOf.set(v.id, { title: v.title, type: "video", slug: null });
  for (const a of articles)
    titleOf.set(a.id, { title: a.title, type: "article", slug: a.slug });
  const all: LatestComment[] = [];
  for (const [workId, eng] of Object.entries(store)) {
    const meta = titleOf.get(workId);
    if (!meta) continue;
    for (const c of eng.comments) {
      all.push({
        ...c,
        workId,
        workTitle: meta.title,
        workType: meta.type,
        workSlug: meta.slug,
        href: meta.type === "article" && meta.slug ? `/works/articles/${meta.slug}` : `/videos/${workId}`,
      });
    }
  }
  return all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

/* ---------------- 粉丝统计分析 ---------------- */

export interface FollowerAnalytics {
  total: number;
  last7Days: number;
  last30Days: number;
  /** 最近 30 天每日新增（按 HKT 日期） */
  daily: { date: string; count: number }[];
  /** 24 小时分布（索引 0~23，按 HKT 小时） */
  hourly: number[];
}

/** HKT = UTC+8，将 ISO 时间转为 HKT 的本地日期字符串 YYYY-MM-DD 与小时 0-23 */
function toHktParts(iso: string): { date: string; hour: number } {
  const d = new Date(iso);
  // 直接加 8 小时再取 UTC 字段，避免 Intl 在 Edge 下的差异
  const hkt = new Date(d.getTime() + 8 * 3600 * 1000);
  const y = hkt.getUTCFullYear();
  const m = String(hkt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(hkt.getUTCDate()).padStart(2, "0");
  return { date: `${y}-${m}-${day}`, hour: hkt.getUTCHours() };
}

export async function getFollowerAnalyticsAsync(): Promise<FollowerAnalytics> {
  let dates: string[] = [];

  if (storage.useD1) {
    try {
      const rows = (
        await storage.db!.prepare("SELECT created_at FROM follows").all<{ created_at: string }>()
      ).results;
      dates = rows.map((r) => r.created_at);
    } catch (e) {
      console.warn("[D1] getFollowerAnalytics 失败：", e);
    }
  } else {
    dates = readFollowsLocal().map((f) => f.createdAt);
  }

  const now = Date.now();
  const dayMs = 86400000;
  const cutoff7 = now - 7 * dayMs;
  const cutoff30 = now - 30 * dayMs;

  let last7Days = 0;
  let last30Days = 0;
  const dailyMap = new Map<string, number>();
  const hourly = new Array(24).fill(0);

  // 生成最近 30 天的日期骨架（HKT），保证无新增的天也显示 0
  const todayHkt = new Date(now + 8 * 3600 * 1000);
  for (let i = 29; i >= 0; i--) {
    const d = new Date(todayHkt.getTime() - i * dayMs);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    dailyMap.set(`${y}-${m}-${day}`, 0);
  }

  for (const iso of dates) {
    const ts = new Date(iso).getTime();
    if (ts >= cutoff7) last7Days++;
    if (ts >= cutoff30) last30Days++;
    const { date, hour } = toHktParts(iso);
    if (dailyMap.has(date)) {
      dailyMap.set(date, (dailyMap.get(date) || 0) + 1);
    }
    hourly[hour] = (hourly[hour] || 0) + 1;
  }

  const daily = Array.from(dailyMap.entries()).map(([date, count]) => ({ date, count }));

  return { total: dates.length, last7Days, last30Days, daily, hourly };
}

/* ---------------- 评论管理（后台） ---------------- */

export interface AdminComment {
  id: string;
  workId: string;
  workTitle: string;
  workType: "video" | "article";
  workSlug: string | null;
  login: string;
  name: string;
  avatar: string;
  content: string;
  createdAt: string;
}

/** 获取全站评论（按时间倒序，最多 200 条），带作品信息 */
export async function getAllCommentsAsync(limit = 200): Promise<AdminComment[]> {
  if (storage.useD1) {
    try {
      const rows = (
        await storage.db!
          .prepare(
            `SELECT c.id, c.work_id, c.login, c.name, c.avatar, c.content, c.created_at,
                    w.title AS work_title, w.type AS work_type, w.slug AS work_slug
             FROM comments c JOIN works w ON w.id = c.work_id
             ORDER BY c.created_at DESC LIMIT ?1`
          )
          .bind(limit)
          .all<{
            id: string;
            work_id: string;
            login: string;
            name: string;
            avatar: string;
            content: string;
            created_at: string;
            work_title: string;
            work_type: string;
            work_slug: string | null;
          }>()
      ).results;
      return rows.map((r) => ({
        id: r.id,
        workId: r.work_id,
        workTitle: r.work_title,
        workType: r.work_type as "video" | "article",
        workSlug: r.work_slug,
        login: r.login,
        name: r.name,
        avatar: r.avatar,
        content: r.content,
        createdAt: r.created_at,
      }));
    } catch (e) {
      console.warn("[D1] getAllComments 失败：", e);
    }
  }
  // 本地 JSON 回退（管理端视角：使用未过滤的原始读取，草稿/下架作品的评论仍可见）
  const store = readLocal();
  const worksAll = await getUserWorksAsync();
  const videos = worksAll.videos;
  const articles = worksAll.articles;
  const titleOf = new Map<string, { title: string; type: "video" | "article"; slug: string | null }>();
  for (const v of videos) titleOf.set(v.id, { title: v.title, type: "video", slug: null });
  for (const a of articles)
    titleOf.set(a.id, { title: a.title, type: "article", slug: a.slug });
  const all: AdminComment[] = [];
  for (const [workId, eng] of Object.entries(store)) {
    const meta = titleOf.get(workId);
    if (!meta) continue;
    for (const c of eng.comments) {
      all.push({
        id: c.id,
        workId,
        workTitle: meta.title,
        workType: meta.type,
        workSlug: meta.slug,
        login: c.login,
        name: c.name,
        avatar: c.avatar,
        content: c.content,
        createdAt: new Date(c.date).toISOString(),
      });
    }
  }
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

/** 删除评论（D1 + 本地同步） */
export async function deleteCommentAsync(id: string): Promise<boolean> {
  let removed = false;
  if (storage.useD1) {
    try {
      const res = await storage.db!
        .prepare("DELETE FROM comments WHERE id = ?1")
        .bind(id)
        .run();
      removed = (res as { meta: { changes: number } }).meta.changes > 0;
    } catch (e) {
      console.warn("[D1] deleteComment 失败：", e);
    }
  }
  // 本地 JSON 同步删除
  const store = readLocal();
  let changed = false;
  for (const [workId, eng] of Object.entries(store)) {
    const before = eng.comments.length;
    eng.comments = eng.comments.filter((c) => c.id !== id);
    if (eng.comments.length !== before) changed = true;
  }
  if (changed) writeLocal(store);
  return removed || changed;
}
