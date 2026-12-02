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

/* ---------- Edge runtime fallback：静态 JSON 模块 ----------
 * Edge runtime 没有 Node fs，Next.js 会把这些 JSON import 在构建时 inline 到 bundle。
 * Node runtime 走 fs 读文件（开发时改 JSON 立刻热更新），Edge runtime 返回这里的快照。
 * 注意：本地 Edge 模式下修改 data/*.json 需重启 dev server 才能生效。
 */
import edgeFallbackWorks from "@/data/user-works.json";
import edgeFallbackMessages from "@/data/messages.json";
import edgeFallbackEngagement from "@/data/engagement.json";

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

export type WorkType = "video" | "article";

export interface WorkRow {
  id: string;
  type: WorkType;
  title: string;
  slug: string | null;
  description: string;
  cover_image: string;
  video_url: string;
  /** B 站视频链接（可选，D1 未 ALTER 时不存在） */
  bilibili_url?: string | null;
  /** YouTube 视频链接（可选） */
  youtube_url?: string | null;
  /** 视频比例（可选："16:9" / "9:16"） */
  aspect_ratio?: string | null;
  /** B站 aid（外链播放器需要，D1 未 ALTER 时不存在） */
  bilibili_aid?: string | null;
  /** B站 cid（同上） */
  bilibili_cid?: string | null;
  duration: string;
  content: string;
  category: string;
  sub_category: string;
  tags_json: string;
  owner_id: string;
  status: string;
  created_at: string;
  updated_at: string;
}

/** 把一条 D1 work 行 → 业务层 Video */
export function rowToVideo(r: WorkRow): Video {
  const ar = r.aspect_ratio?.trim();
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? "",
    coverImage: r.cover_image ?? "",
    videoUrl: r.video_url ?? "",
    bilibiliUrl: r.bilibili_url?.trim() || undefined,
    youtubeUrl: r.youtube_url?.trim() || undefined,
    aspectRatio: ar === "16:9" || ar === "9:16" ? ar : undefined,
    bilibiliAid: r.bilibili_aid ? Number(r.bilibili_aid) : undefined,
    bilibiliCid: r.bilibili_cid ? Number(r.bilibili_cid) : undefined,
    duration: r.duration ?? "",
    date: r.created_at?.slice(0, 10) ?? "",
    tags: parseTags(r.tags_json),
    category: r.category ?? "",
    subCategory: r.sub_category ?? "",
    owner: r.owner_id ?? "creator",
    status: (r.status as "published" | "draft" | "unpublished") ?? "published",
  };
}

/** 把一条 D1 work 行 → 业务层 Article */
export function rowToArticle(r: WorkRow): Article {
  return {
    id: r.id,
    slug: r.slug ?? "",
    title: r.title,
    description: r.description ?? "",
    coverImage: r.cover_image ?? "",
    category: r.category ?? "",
    subCategory: r.sub_category ?? "",
    date: r.created_at?.slice(0, 10) ?? "",
    tags: parseTags(r.tags_json),
    content: r.content ?? "",
    owner: r.owner_id ?? "creator",
    status: (r.status as "published" | "draft" | "unpublished") ?? "published",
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

export type D1DatabaseLike = {
  prepare(sql: string): D1StatementLike;
};

// Cloudflare 请求上下文在不同运行时下挂在 globalThis 的不同 symbol 上：
//   - __cloudflare-context__           → OpenNext（Cloudflare Workers，当前部署方式）
//   - __cloudflare-request-context__   → next-on-pages（Cloudflare Pages，历史方式）
// 两个都探测，保证迁移前后都能拿到 env 绑定。
const CF_CTX_SYMBOL = Symbol.for("__cloudflare-context__");
const CF_PAGES_CTX_SYMBOL = Symbol.for("__cloudflare-request-context__");

type CfContextLike = { env?: Record<string, unknown> };

function getCloudflareEnv(): Record<string, unknown> | null {
  if (process.env.NEXT_PUBLIC_USE_CF_STORAGE !== "true") return null;
  try {
    const g = globalThis as typeof globalThis & {
      [CF_CTX_SYMBOL]?: CfContextLike;
      [CF_PAGES_CTX_SYMBOL]?: CfContextLike;
    };
    return g[CF_CTX_SYMBOL]?.env ?? g[CF_PAGES_CTX_SYMBOL]?.env ?? null;
  } catch {
    return null;
  }
}

/**
 * 尝试从 next-on-pages 请求上下文中取 DB binding。
 * - 无请求上下文 / 无绑定 / 未启用开关 → 返回 null
 */
export function tryGetD1(): D1DatabaseLike | null {
  const env = getCloudflareEnv();
  if (!env) return null;
  return (env.DB as D1DatabaseLike) ?? null;
}

/* ---------------- 本地 JSON 回退层 ---------------- */

export interface LocalStore {
  works: { videos: Video[]; articles: Article[] };
  messages: Message[];
  engagement: Record<string, { likes: string[]; comments: Comment[] }>;
}

export function readLocal(): LocalStore {
  // Edge runtime 没有 Node fs → 返回预导入的 JSON 快照（构建时 inline）
  // 本地 dev 下 Edge 页面 + 无 D1 binding 的场景走这里，保证有数据可读
  if (!ensureNodeModules()) {
    return {
      works: edgeFallbackWorks as unknown as { videos: Video[]; articles: Article[] },
      messages: edgeFallbackMessages as unknown as Message[],
      engagement: edgeFallbackEngagement as unknown as Record<string, { likes: string[]; comments: Comment[] }>,
    };
  }
  // Node runtime：fs 读文件（开发时改 JSON 立刻热更新，无需重新编译）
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
  try {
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
  } catch {
    // workerd 沙箱文件系统不可写：本地 JSON 同步失败时静默忽略，数据以 D1 为准
  }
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
