import { YOUTUBE_CHANNEL_URL, YOUTUBE_VIDEO_COUNT } from "./site";

export interface YouTubeStats {
  /** 总观看次数（如 "5,430"） */
  viewCount: string;
  videoCount: number;
  /** live = 实时抓取；fallback = 抓取失败使用兜底值 */
  source: "live" | "fallback";
  /** 临时诊断字段：抓取失败原因（修复后移除） */
  error?: string;
}

interface CacheEntry {
  stats: YouTubeStats;
  expiresAt: number;
}

const TTL_MS = 6 * 60 * 60 * 1000;
const FAIL_TTL_MS = 30 * 60 * 1000;

// 挂在 globalThis 上，避免 dev 热更新/多模块实例时缓存丢失
const cacheHost = globalThis as unknown as {
  __ytStatsCache?: CacheEntry;
};

/**
 * 抓取 YouTube 频道总观看次数。
 * 订阅数在匿名页面拿不到（无 API key），此处只抓 /about 页内嵌的 viewCountText，
 * 影片数为静态配置值。失败时返回兜底值并短缓存，避免每次请求都打外网。
 */
export async function getYouTubeStats(): Promise<YouTubeStats> {
  const fallback: YouTubeStats = {
    viewCount: "5,430",
    videoCount: YOUTUBE_VIDEO_COUNT,
    source: "fallback",
  };

  const cached = cacheHost.__ytStatsCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.stats;
  }

  try {
    // 匿名 HTML 只有 /about 页内嵌 viewCountText，必须带浏览器 UA；
    // CONSENT/SOCS cookie 用于绕过 YouTube 对数据中心 IP 的 consent 重定向页
    const res = await fetch(`${YOUTUBE_CHANNEL_URL}/about?hl=zh-CN`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "zh-CN,zh;q=0.9",
        Cookie: "CONSENT=YES+cb.20240101-00-p0.en+FX+000; SOCS=CAI",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`YouTube /about ${res.status}`);
    const html = await res.text();
    const m = html.match(/"viewCountText":\{"content":"([^"]+)"/);
    if (!m) {
      // 临时增强诊断：失败时透出响应特征（修复后移除）
      throw new Error(
        `no viewCountText | status=${res.status} url=${res.url} len=${html.length} hasInit=${html.includes("ytInitialData")} head=${html.slice(0, 150).replace(/\s+/g, " ")}`
      );
    }
    // "5,430次观看" / "5,430 views" → "5,430"
    const viewCount = m[1].replace(/[^\d,]/g, "") || fallback.viewCount;
    const stats: YouTubeStats = {
      viewCount,
      videoCount: YOUTUBE_VIDEO_COUNT,
      source: "live",
    };
    cacheHost.__ytStatsCache = { stats, expiresAt: Date.now() + TTL_MS };
    return stats;
  } catch (e) {
    console.warn("[youtube] 抓取频道数据失败，使用兜底值：", e);
    const stats: YouTubeStats = {
      ...fallback,
      error: e instanceof Error ? `${e.name}: ${e.message}` : String(e),
    };
    cacheHost.__ytStatsCache = { stats, expiresAt: Date.now() + FAIL_TTL_MS };
    return stats;
  }
}
