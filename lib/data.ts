import resourcesData from "@/data/resources.json";
import type { Locale } from "@/lib/i18n";
import { storage, rowToVideo, rowToArticle, type WorkRow, type WorkType } from "@/lib/db";

export interface Video {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  /** 原始视频 URL（mp4 / 任意源；若为空则用下方平台链接） */
  videoUrl: string;
  /** B 站视频链接（任意格式，组件内自动解析；与 bilibiliId 二选一） */
  bilibiliUrl?: string;
  /** YouTube 视频链接（任意格式，组件内自动解析；与 youtubeId 二选一） */
  youtubeUrl?: string;
  /** 视频比例；未填时默认 16:9 */
  aspectRatio?: "16:9" | "9:16";
  /** B站 aid（外链播放器需要；已持久化时前台免 preview 请求） */
  bilibiliAid?: number;
  /** B站 cid */
  bilibiliCid?: number;
  duration: string;
  date: string;
  tags?: string[];
  category: string;
  subCategory: string;
  owner?: string;
  status?: "published" | "draft" | "unpublished";
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverImage: string;
  category: string;
  subCategory: string;
  date: string;
  tags?: string[];
  content: string;
  owner?: string;
  status?: "published" | "draft" | "unpublished";
}

export type WorkItem =
  | ({ type: "video" } & Video)
  | ({ type: "article" } & Article);

export interface CategoryNode {
  name: string;
  subs: string[];
}

export interface UserWorks {
  videos: Video[];
  articles: Article[];
}

/* ============================================================
 *  D1 查询工具
 * ============================================================ */

let worksEnsurePromise: Promise<void> | null = null;

/** 首次读写时自动建 works 表并补列（无需手动跑迁移） */
async function ensureWorksTable(): Promise<void> {
  if (!worksEnsurePromise) {
    worksEnsurePromise = (async () => {
      const db = storage.db;
      if (!db) return;
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS works (
            id          TEXT PRIMARY KEY,
            type        TEXT NOT NULL,
            title       TEXT NOT NULL,
            slug        TEXT,
            description TEXT DEFAULT '',
            cover_image TEXT DEFAULT '',
            video_url   TEXT DEFAULT '',
            duration    TEXT DEFAULT '',
            content     TEXT DEFAULT '',
            category    TEXT DEFAULT '',
            sub_category TEXT DEFAULT '',
            tags_json   TEXT DEFAULT '[]',
            owner_id    TEXT DEFAULT '',
            status      TEXT DEFAULT 'published',
            created_at  TEXT NOT NULL,
            updated_at  TEXT NOT NULL
          )`
        )
        .run();
      for (const col of [
        ["owner_id", "TEXT DEFAULT ''"],
        ["status", "TEXT DEFAULT 'published'"],
        ["bilibili_url", "TEXT DEFAULT ''"],
        ["youtube_url", "TEXT DEFAULT ''"],
        ["aspect_ratio", "TEXT DEFAULT ''"],
        ["bilibili_aid", "TEXT DEFAULT ''"],
        ["bilibili_cid", "TEXT DEFAULT ''"],
      ] as const) {
        try {
          await db
            .prepare(`ALTER TABLE works ADD COLUMN ${col[0]} ${col[1]}`)
            .run();
        } catch {
          // 列已存在
        }
      }

      // 站长 owner_id 迁移：历史上用 login/UID 写的作品统一归位到 "creator"
      // 后台发布 route.ts 之前写的是 guard.login（dataspac），不是 "creator"
      try {
        const { getOwnerUsernames } = await import("@/lib/auth");
        const owners = Array.from(getOwnerUsernames()); // ["Vvv1940905115", "dataspac"]
        if (owners.length > 0) {
          const placeholders = owners.map((_, i) => `LOWER(?${i + 1})`).join(",");
          await db
            .prepare(
              `UPDATE works SET owner_id = 'creator' WHERE LOWER(owner_id) IN (${placeholders})`
            )
            .bind(...owners.map((o) => o.toLowerCase()))
            .run();
        }
      } catch {
        // ignore — 迁移失败不阻塞主流程
      }
    })();
  }
  return worksEnsurePromise;
}

async function allWorksFromD1(
  filters?: { status?: string; type?: string }
): Promise<UserWorks> {
  await ensureWorksTable();
  const db = storage.db!;
  let sql = "SELECT * FROM works";
  const conditions: string[] = [];
  const values: string[] = [];

  if (filters?.status) {
    conditions.push("status = ?");
    values.push(filters.status);
  }
  if (filters?.type) {
    conditions.push("type = ?");
    values.push(filters.type);
  }
  if (conditions.length) {
    sql += " WHERE " + conditions.join(" AND ");
  }
  sql += " ORDER BY created_at DESC";

  const stmt = db.prepare(sql);
  const rows = (await stmt.bind(...values).all<WorkRow>()).results;
  const videos: Video[] = [];
  const articles: Article[] = [];
  for (const r of rows) {
    if (r.type === "video") videos.push(rowToVideo(r));
    else articles.push(rowToArticle(r));
  }
  return { videos, articles };
}

/** 管理员获取所有作品（含草稿/下架），支持筛选 */
export async function getAllWorksAsync(
  filters?: { status?: string; type?: string }
): Promise<WorkItem[]> {
  if (storage.useD1) {
    try {
      const works = await allWorksFromD1(filters);
      const videos = works.videos.map((v) => ({ ...v, type: "video" as const }));
      const articles = works.articles.map((a) => ({ ...a, type: "article" as const }));
      return [...videos, ...articles]// 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
    } catch (e) {
      console.warn("[D1] works 读取失败：", e);
    }
  }
  // fallback
  const store = storage.readLocal().works;
  let videos = store.videos.map((v) => ({ ...v, type: "video" as const }));
  let articles = store.articles.map((a) => ({ ...a, type: "article" as const }));
  if (filters?.type === "video") articles = [];
  if (filters?.type === "article") videos = [];
  return [...videos, ...articles]// 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

/* ============================================================
 *  读路径：D1 / 本地 JSON 二选一
 * ============================================================ */

export function getUserWorks(): UserWorks {
  return storage.readLocal().works;
}

/**
 * 异步版本：优先 D1，其次回落到 JSON（用于 API Route / Server 组件）。
 * 由于 getUserWorks 历史上是同步签名，这里额外提供异步接口供新代码使用。
 */
export async function getUserWorksAsync(): Promise<UserWorks> {
  if (storage.useD1) {
    try {
      return await allWorksFromD1();
    } catch (e) {
      console.warn("[D1] works 读取失败，回落到本地 JSON：", e);
      return storage.readLocal().works;
    }
  }
  return storage.readLocal().works;
}

/* ============================================================
 *  写路径：D1 和本地 JSON 都写入（双写，保证本地预览可用）
 * ============================================================ */

export function saveUserWork(type: "video" | "article", data: Video | Article) {
  const store = storage.readLocal();
  if (type === "video") store.works.videos.unshift(data as Video);
  else store.works.articles.unshift(data as Article);
  storage.writeLocal(store);
  // D1 异步双写（同步函数内不 await，触发方无需感知）
  void saveUserWorkD1(type, data).catch((e) =>
    console.warn("[D1] saveUserWork 失败：", e)
  );
}

/**
 * 异步版本：等待 D1 写入完成再返回。
 * 用于 POST/PUT 等需要"写完立即能读到"的 API 场景，避免 Edge 运行时
 * 请求结束前 D1 写入尚未落盘导致的读不到问题。
 */
export async function saveUserWorkAsync(
  work: Record<string, unknown>
): Promise<string> {
  const type = (work.type as "video" | "article") || "video";
  // 自动生成 slug / id（用户没填的话）
  const slug =
    (work.slug as string) ||
    generateSlug(work.title as string) ||
    `work-${Date.now()}`;
  const id = (work.id as string) || slug;
  const date =
    (work.date as string) ||
    new Date().toISOString().slice(0, 10);
  const data = { ...work, slug, id, date } as unknown as Video | Article;

  const store = storage.readLocal();
  if (type === "video") store.works.videos.unshift(data as Video);
  else store.works.articles.unshift(data as Article);
  storage.writeLocal(store);
  await saveUserWorkD1(type, data).catch((e) =>
    console.warn("[D1] saveUserWork 失败：", e)
  );
  return id;
}

function generateSlug(title: string): string {
  if (!title) return "";
  return title
    .toLowerCase()
    .replace(/[^\w\s\u4e00-\u9fa5-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
}

async function saveUserWorkD1(type: WorkType, data: Video | Article) {
  if (!storage.useD1) return;
  await ensureWorksTable();
  const now = new Date().toISOString();
  const db = storage.db!;
  if (type === "video") {
    const v = data as Video;
    await db
      .prepare(
        `INSERT INTO works (id,type,title,slug,description,cover_image,video_url,bilibili_url,youtube_url,aspect_ratio,bilibili_aid,bilibili_cid,duration,content,category,sub_category,tags_json,owner_id,status,created_at,updated_at)
         VALUES (?1,?2,?3,NULL,?4,?5,?6,?7,?8,?9,?10,?11,?12,'',?13,?14,?15,?16,?17,?18,?19)`
      )
      .bind(
        v.id,
        "video",
        v.title,
        v.description ?? "",
        v.coverImage ?? "",
        v.videoUrl ?? "",
        v.bilibiliUrl ?? "",
        v.youtubeUrl ?? "",
        v.aspectRatio ?? "",
        v.bilibiliAid != null ? String(v.bilibiliAid) : "",
        v.bilibiliCid != null ? String(v.bilibiliCid) : "",
        v.duration ?? "",
        v.category ?? "",
        v.subCategory ?? "",
        JSON.stringify(v.tags ?? []),
        v.owner ?? "creator",
        v.status ?? "published",
        v.date || now.slice(0, 10),
        now
      )
      .run();
  } else {
    const a = data as Article;
    await db
      .prepare(
        `INSERT INTO works (id,type,title,slug,description,cover_image,video_url,bilibili_url,youtube_url,aspect_ratio,duration,content,category,sub_category,tags_json,owner_id,status,created_at,updated_at)
         VALUES (?1,?2,?3,?4,?5,?6,'','','','','',?7,?8,?9,?10,?11,?12,?13,?14)`
      )
      .bind(
        a.id,
        "article",
        a.title,
        a.slug || null,
        a.description ?? "",
        a.coverImage ?? "",
        a.content ?? "",
        a.category ?? "",
        a.subCategory ?? "",
        JSON.stringify(a.tags ?? []),
        a.owner ?? "creator",
        a.status ?? "published",
        a.date || now.slice(0, 10),
        now
      )
      .run();
  }
}

export function updateUserWork(
  id: string,
  partial: Partial<Video & Article>
): boolean {
  const store = storage.readLocal();
  const v = store.works.videos.find((x) => x.id === id);
  if (v) {
    Object.assign(v, partial);
    storage.writeLocal(store);
    void updateUserWorkD1(id, partial).catch((e) =>
      console.warn("[D1] updateUserWork 失败：", e)
    );
    return true;
  }
  const a = store.works.articles.find((x) => x.id === id);
  if (a) {
    Object.assign(a, partial);
    storage.writeLocal(store);
    void updateUserWorkD1(id, partial).catch((e) =>
      console.warn("[D1] updateUserWork 失败：", e)
    );
    return true;
  }
  return false;
}

export async function updateUserWorkAsync(
  id: string,
  partial: Partial<Video & Article>
): Promise<boolean> {
  // D1 环境：直接操作 D1，本地 JSON 仅同步
  if (storage.useD1) {
    await updateUserWorkD1(id, partial);
    // 同步本地 JSON（如果可用）
    const store = storage.readLocal();
    const v = store.works.videos.find((x) => x.id === id);
    if (v) { Object.assign(v, partial); storage.writeLocal(store); return true; }
    const a = store.works.articles.find((x) => x.id === id);
    if (a) { Object.assign(a, partial); storage.writeLocal(store); return true; }
    return true; // D1 已更新，即使本地 JSON 找不到也视为成功
  }
  // 本地 JSON 回退
  const store = storage.readLocal();
  const v = store.works.videos.find((x) => x.id === id);
  if (v) {
    Object.assign(v, partial);
    storage.writeLocal(store);
    return true;
  }
  const a = store.works.articles.find((x) => x.id === id);
  if (a) {
    Object.assign(a, partial);
    storage.writeLocal(store);
    return true;
  }
  return false;
}

async function updateUserWorkD1(id: string, partial: Partial<Video & Article>) {
  if (!storage.useD1) return;
  const db = storage.db!;
  const setClauses: string[] = [];
  const values: (string | null)[] = [];
  let idx = 1;
  // key: DB 列名（snake_case） ，value: 业务对象属性名（camelCase）
  const map: Record<string, keyof Partial<Video & Article>> = {
    title: "title",
    description: "description",
    cover_image: "coverImage",
    video_url: "videoUrl",
    bilibili_url: "bilibiliUrl",
    youtube_url: "youtubeUrl",
    aspect_ratio: "aspectRatio",
    bilibili_aid: "bilibiliAid",
    bilibili_cid: "bilibiliCid",
    duration: "duration",
    content: "content",
    category: "category",
    sub_category: "subCategory",
    created_at: "date",
    slug: "slug",
    tags_json: "tags",
    owner_id: "owner",
    status: "status",
  };
  for (const col of Object.keys(map)) {
    const src = map[col];
    if (src in partial && partial[src] !== undefined) {
      let v: unknown = (partial as Record<string, unknown>)[src];
      if (src === "tags") v = JSON.stringify(v ?? []);
      setClauses.push(`${col} = ?${idx++}`);
      values.push(String(v ?? ""));
    }
  }
  if (!setClauses.length) return;
  setClauses.push(`updated_at = ?${idx++}`);
  values.push(new Date().toISOString());
  values.push(id);
  await db
    .prepare(`UPDATE works SET ${setClauses.join(", ")} WHERE id = ?${idx}`)
    .bind(...values)
    .run();
}

export function deleteUserWork(id: string): boolean {
  const store = storage.readLocal();
  const beforeV = store.works.videos.length;
  store.works.videos = store.works.videos.filter((x) => x.id !== id);
  const beforeA = store.works.articles.length;
  store.works.articles = store.works.articles.filter((x) => x.id !== id);
  const changed =
    store.works.videos.length !== beforeV || store.works.articles.length !== beforeA;
  if (changed) {
    storage.writeLocal(store);
    void deleteUserWorkD1(id).catch((e) =>
      console.warn("[D1] deleteUserWork 失败：", e)
    );
    return true;
  }
  return false;
}

export async function deleteUserWorkAsync(id: string): Promise<boolean> {
  // D1 环境：直接操作 D1
  if (storage.useD1) {
    await deleteUserWorkD1(id);
    // 同步本地 JSON（如果可用）
    const store = storage.readLocal();
    const beforeV = store.works.videos.length;
    store.works.videos = store.works.videos.filter((x) => x.id !== id);
    const beforeA = store.works.articles.length;
    store.works.articles = store.works.articles.filter((x) => x.id !== id);
    if (store.works.videos.length !== beforeV || store.works.articles.length !== beforeA) {
      storage.writeLocal(store);
    }
    return true; // D1 已删除，视为成功
  }
  // 本地 JSON 回退
  const store = storage.readLocal();
  const beforeV = store.works.videos.length;
  store.works.videos = store.works.videos.filter((x) => x.id !== id);
  const beforeA = store.works.articles.length;
  store.works.articles = store.works.articles.filter((x) => x.id !== id);
  const changed =
    store.works.videos.length !== beforeV || store.works.articles.length !== beforeA;
  if (changed) {
    storage.writeLocal(store);
    return true;
  }
  return false;
}

async function deleteUserWorkD1(id: string) {
  if (!storage.useD1) return;
  const db = storage.db!;
  await db.prepare("DELETE FROM works WHERE id = ?1").bind(id).run();
}

export function findUserWorkById(id: string): Video | Article | undefined {
  const store = storage.readLocal().works;
  return store.videos.find((x) => x.id === id) ?? store.articles.find((x) => x.id === id);
}

/* ============================================================
 *  列表 / 详情查询（同步版本走本地 JSON）
 * ============================================================ */

/** 公开面仅展示已发布作品（R-N1）；历史数据缺省 status 视为已发布 */
function isPublished(w: { status?: "published" | "draft" | "unpublished" }): boolean {
  return (w.status ?? "published") === "published";
}

export function getVideos(): Video[] {
  return getUserWorks()
    .videos.filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export function getVideoById(id: string): Video | undefined {
  return getUserWorks().videos.find((v) => v.id === id && isPublished(v));
}

export function getRelatedVideos(id: string, count = 3): Video[] {
  return getUserWorks()
    .videos.filter((v) => v.id !== id && isPublished(v))
    .slice(0, count);
}

export function getArticles(): Article[] {
  return getUserWorks()
    .articles.filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export function getArticleBySlug(slug: string): Article | undefined {
  return getUserWorks().articles.find((a) => a.slug === slug && isPublished(a));
}

export function getWorks(): WorkItem[] {
  const videos = getVideos().map((v) => ({ ...v, type: "video" as const }));
  const articles = getArticles().map((a) => ({ ...a, type: "article" as const }));
  return [...videos, ...articles]// 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export function getWorksByCategory(
  category?: string,
  subCategory?: string,
  type?: "video" | "article"
): WorkItem[] {
  return getWorks().filter((w) => {
    if (type && w.type !== type) return false;
    if (category && w.category !== category) return false;
    if (subCategory && w.subCategory !== subCategory) return false;
    return true;
  });
}

/* ============================================================
 *  创作者已发布作品（仅 user-works / D1 works 表）
 * ============================================================ */

export function getCreatorVideos(): Video[] {
  return getUserWorks()
    .videos.filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export function getCreatorVideoById(id: string): Video | undefined {
  return getUserWorks().videos.find((v) => v.id === id && isPublished(v));
}

export function getCreatorArticles(): Article[] {
  return getUserWorks()
    .articles.filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export function getCreatorArticleBySlug(slug: string): Article | undefined {
  return getUserWorks().articles.find((a) => a.slug === slug && isPublished(a));
}

export function getCreatorWorks(): WorkItem[] {
  const videos = getCreatorVideos().map((v) => ({ ...v, type: "video" as const }));
  const articles = getCreatorArticles().map((a) => ({ ...a, type: "article" as const }));
  return [...videos, ...articles]// 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

/* ---------- 异步版本：优先 D1，降级本地 JSON ---------- */

export async function getCreatorVideosAsync(): Promise<Video[]> {
  const works = await getUserWorksAsync();
  return works.videos
    .filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export async function getCreatorArticlesAsync(): Promise<Article[]> {
  const works = await getUserWorksAsync();
  return works.articles
    .filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export async function getCreatorArticleBySlugAsync(slug: string): Promise<Article | undefined> {
  const works = await getUserWorksAsync();
  return works.articles.find((a) => a.slug === slug && isPublished(a));
}

export async function getCreatorWorksAsync(): Promise<WorkItem[]> {
  const works = await getUserWorksAsync();
  const videos = works.videos
    .filter(isPublished)
    .map((v) => ({ ...v, type: "video" as const }));
  const articles = works.articles
    .filter(isPublished)
    .map((a) => ({ ...a, type: "article" as const }));
  return [...videos, ...articles]// 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

/** 按归属者查询已发布作品（个人主页内容回流），D1 优先、本地 JSON 兜底 */
export async function getWorksByOwnerAsync(owner: string): Promise<WorkItem[]> {
  const db = storage.db;
  if (db) {
    try {
      const rows = (
        await db
          .prepare(
            "SELECT * FROM works WHERE owner_id = ?1 AND status = 'published' ORDER BY created_at DESC"
          )
          .bind(owner)
          .all<WorkRow>()
      ).results;
      const items: WorkItem[] = [];
      for (const r of rows) {
        if (r.type === "video") items.push({ ...rowToVideo(r), type: "video" });
        else items.push({ ...rowToArticle(r), type: "article" });
      }
      return items;
    } catch (e) {
      console.warn("[D1] getWorksByOwnerAsync 失败：", e);
    }
  }
  const store = storage.readLocal().works;
  const videos = store.videos
    .filter((v) => (v.owner ?? "creator") === owner && isPublished(v))
    .map((v) => ({ ...v, type: "video" as const }));
  const articles = store.articles
    .filter((a) => (a.owner ?? "creator") === owner && isPublished(a))
    .map((a) => ({ ...a, type: "article" as const }));
  return [...videos, ...articles]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export async function getVideosAsync(): Promise<Video[]> {
  const works = await getUserWorksAsync();
  return works.videos
    .filter(isPublished)
    .slice()
    // 由 sortByDateDesc 统一处理
// eslint-disable-next-line @typescript-eslint/no-explicit-any
.sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export async function getVideoByIdAsync(id: string): Promise<Video | undefined> {
  const works = await getUserWorksAsync();
  return works.videos.find((v) => v.id === id && isPublished(v));
}

export async function getRelatedVideosAsync(id: string, count = 3): Promise<Video[]> {
  const works = await getUserWorksAsync();
  return works.videos.filter((v) => v.id !== id && isPublished(v)).slice(0, count);
}

export function getCreatorCategoryTree(): CategoryNode[] {
  const map = new Map<string, Set<string>>();
  getCreatorWorks().forEach((w) => {
    if (!map.has(w.category)) map.set(w.category, new Set());
    map.get(w.category)!.add(w.subCategory);
  });
  return Array.from(map.entries()).map(([name, subs]) => ({
    name,
    subs: Array.from(subs).sort(),
  }));
}

export function getCategoryTree(): CategoryNode[] {
  const map = new Map<string, Set<string>>();
  getWorks().forEach((w) => {
    if (!map.has(w.category)) map.set(w.category, new Set());
    map.get(w.category)!.add(w.subCategory);
  });
  return Array.from(map.entries()).map(([name, subs]) => ({
    name,
    subs: Array.from(subs).sort(),
  }));
}

/* ============================================================
 *  资源工具国际化（resources.json 纯静态，无需改造）
 * ============================================================ */

type TrilingualString = { zh: string; hk: string; en: string };

interface RawResourceItem {
  name: TrilingualString;
  description: TrilingualString;
  url: string;
  icon?: string;
}

interface RawResourceGroup {
  category: TrilingualString;
  subCategory: TrilingualString;
  items: RawResourceItem[];
}

export interface ResourceItem {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

export interface ResourceGroup {
  category: string;
  subCategory: string;
  items: ResourceItem[];
}

function pickLocale(s: TrilingualString, locale: Locale): string {
  return s[locale] ?? s.zh;
}

export function getResourceGroups(locale: Locale): ResourceGroup[] {
  const raw = resourcesData as RawResourceGroup[];
  return raw.map((g) => ({
    category: pickLocale(g.category, locale),
    subCategory: pickLocale(g.subCategory, locale),
    items: g.items.map((it) => ({
      name: pickLocale(it.name, locale),
      description: pickLocale(it.description, locale),
      url: it.url,
      icon: it.icon,
    })),
  }));
}
