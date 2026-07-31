/**
 * Cloudflare D1 数据访问层（附带本地 JSON fallback）
 * -------------------------------------------------------
 * - 生产（Pages SSR）：优先通过 getRequestContext().env.DB 走 D1。
 * - 本地 next dev / 未配置 NEXT_PUBLIC_USE_CF_STORAGE：
 *   回落到 data/*.json 文件，保证开发体验不受影响。
 *
 * 注意：
 *   为避免 next-on-pages 的 CLI/工具代码在构建时被 webpack 打包，
 *   我们通过全局类型拿到 env（不走 require 路径），
 *   具体模式参考官方 bindings 示例：getRequestContext() 直接从 @cloudflare/next-on-pages 入口引入。
 */

import type { Video, Article } from "@/lib/data";
import type { Message } from "@/lib/messages";
import type { Comment } from "@/lib/engagement";

// Node.js built-ins - only available in Node.js runtime, not in Edge/Workers
let _fs: typeof import("fs") | null = null;
let _path: typeof import("path") | null = null;
function ensureNodeModules() {
  if (_fs && _path) return true;
  try {
    if (typeof process !== "undefined" && process.versions?.node) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      _fs = require("fs");
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      _path = require("path");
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

export type WorkType = "video" | "article";

export interface WorkRow {
  id: string;
  type: WorkType;
  title: string;
  slug: string | null;
  description: string;
  cover_image: string;
  video_url: string;
  duration: string;
  content: string;
  category: string;
  sub_category: string;
  tags_json: string;
  created_at: string;
  updated_at: string;
}

/** 把一条 D1 work 行 → 业务层 Video */
export function rowToVideo(r: WorkRow): Video {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? "",
    coverImage: r.cover_image ?? "",
    videoUrl: r.video_url ?? "",
    duration: r.duration ?? "",
    date: r.created_at.slice(0, 10),
    tags: parseTags(r.tags_json),
    category: r.category ?? "",
    subCategory: r.sub_category ?? "",
  };
}

/** 把一条 D1 work 行 → 业务层 Article */
export function rowToArticle(r: WorkRow): Article {
  return {
    id: r.id,
    slug: r.slug ?? "",
    title: r.title,
    summary: undefined,
    coverImage: r.cover_image ?? "",
    category: r.category ?? "",
    subCategory: r.sub_category ?? "",
    date: r.created_at.slice(0, 10),
    tags: parseTags(r.tags_json),
    content: r.content ?? "",
  };
}

function parseTags(s: string | null | undefined): string[] {
  if (!s) return [];
  try {
    const a = JSON.parse(s);
    return Array.isArray(a) ? a.map(String) : [];
  } catch {
    return [];
  }
}

/* ---------------- D1 环境探测（运行时动态加载） ---------------- */

type D1StatementLike = {
  bind(...values: unknown[]): D1StatementLike;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};

type D1DatabaseLike = {
  prepare(sql: string): D1StatementLike;
};

let _cachedD1: D1DatabaseLike | null | undefined = undefined;

/**
 * 尝试从 next-on-pages 请求上下文中取 DB binding。
 * - 无请求上下文 / 无绑定 / 未启用开关 → 返回 null
 * - 懒加载：只在第一次调用时尝试 require next-on-pages，避免打包进客户端
 */
export function tryGetD1(): D1DatabaseLike | null {
  if (_cachedD1 !== undefined) return _cachedD1;
  if (process.env.NEXT_PUBLIC_USE_CF_STORAGE !== "true") {
    return (_cachedD1 = null);
  }
  try {
    // eval("require") 仅用于 @cloudflare/next-on-pages：
    // 阻止 webpack 将该 CLI 依赖打入 Edge 路由 handler
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rq = eval("require") as NodeRequire;
    const absPath = rq.resolve(
      "@cloudflare/next-on-pages/dist/api/index.js"
    );
    const mod = rq(absPath) as {
      getRequestContext?: () => { env?: { DB?: D1DatabaseLike } };
    };
    const ctx = mod.getRequestContext?.();
    const db = ctx?.env?.DB ?? null;
    return (_cachedD1 = db ?? null);
  } catch (e) {
    return (_cachedD1 = null);
  }
}

/* ---------------- 本地 JSON 回退层 ---------------- */

export interface LocalStore {
  works: { videos: Video[]; articles: Article[] };
  messages: Message[];
  engagement: Record<string, { likes: string[]; comments: Comment[] }>;
}

export function readLocal(): LocalStore {
  if (!ensureNodeModules()) {
    return { works: { videos: [], articles: [] }, messages: [], engagement: {} };
  }
  const read = <T>(file: string, fallback: T): T => {
    const p = getPath()!.join(getProjectRoot(), "data", file);
    try {
      if (!(getFs()?.existsSync(p) ?? false)) return fallback;
      return JSON.parse(getFs()!.readFileSync(p, "utf-8")) as T;
    } catch {
      return fallback;
    }
  };
  const works = read<{ videos: Video[]; articles: Article[] }>("user-works.json", {
    videos: [],
    articles: [],
  });
  const messages = read<Message[]>("messages.json", []);
  const engagement = read<Record<string, { likes: string[]; comments: Comment[] }>>(
    "engagement.json",
    {}
  );
  return { works, messages, engagement };
}

export function writeLocal(store: LocalStore) {
  if (!ensureNodeModules()) return;
  const dir = getPath()!.join(getProjectRoot(), "data");
  if (!(getFs()?.existsSync(dir) ?? false)) getFs()?.mkdirSync(dir, { recursive: true });
  getFs()!.writeFileSync(
    getPath()!.join(dir, "user-works.json"),
    JSON.stringify(store.works, null, 2),
    "utf-8"
  );
  getFs()!.writeFileSync(
    getPath()!.join(dir, "messages.json"),
    JSON.stringify(store.messages, null, 2),
    "utf-8"
  );
  getFs()!.writeFileSync(
    getPath()!.join(dir, "engagement.json"),
    JSON.stringify(store.engagement, null, 2),
    "utf-8"
  );
}

export const storage = {
  get useD1() {
    return !!tryGetD1();
  },
  get db(): D1DatabaseLike | null {
    return tryGetD1();
  },
  readLocal,
  writeLocal,
};
