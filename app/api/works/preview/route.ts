import { NextRequest, NextResponse } from "next/server";
import { parseBilibili, parseYouTube } from "@/lib/video-parser";

export const runtime = "edge";

/**
 * GET /api/works/preview
 *   ?bilibiliUrl=... 或  ?youtubeUrl=...
 *
 * 从 B站 / YouTube 视频链接自动提取元信息：
 *   { title, coverImage, duration }
 *
 * 公共接口——任何人都可以查（后台管理录入视频时自动调用）。
 */

const BILI_API = "https://api.bilibili.com/x/web-interface/view";

interface VideoMeta {
  title?: string;
  coverImage?: string;
  duration?: string;
  /** B站竖版 Story 短视频（外链播放器不支持嵌入，需降级为封面卡片） */
  isStory?: boolean;
  /** B站 aid（外链播放器需要 aid/cid 才能拉取视频流） */
  aid?: number;
  /** B站 cid */
  cid?: number;
}

async function fetchBilibiliMeta(bvid: string): Promise<VideoMeta | null> {
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
  // 先访问 B站首页获取 buvid3 Cookie（B站对无 Cookie 的 API 请求有风控）
  let cookie = "";
  try {
    const home = await fetch("https://www.bilibili.com/", {
      headers: { "User-Agent": UA },
    });
    const setCookie = home.headers.get("set-cookie") || "";
    const m = setCookie.match(/buvid3=([^;]+)/);
    if (m) cookie = `buvid3=${m[1]}`;
  } catch {
    /* 获取 Cookie 失败时继续用基础 headers */
  }

  const res = await fetch(`${BILI_API}?bvid=${bvid}`, {
    headers: {
      "User-Agent": UA,
      Referer: "https://www.bilibili.com/",
      ...(cookie ? { Cookie: cookie } : {}),
    },
  } as RequestInit);
  if (!res.ok) return null;
  const json = (await res.json()) as {
    code: number;
    data?: {
      title: string;
      pic: string;
      duration: number;
      is_story?: boolean;
      aid?: number;
      cid?: number;
    };
  };
  if (json?.code !== 0 || !json.data) return null;
  const d = json.data;
  return {
    title: d.title,
    coverImage: d.pic?.replace(/^http:/, "https:"),
    duration: formatDuration(d.duration),
    isStory: !!d.is_story,
    aid: d.aid,
    cid: d.cid,
  };
}

async function fetchYouTubeMeta(id: string): Promise<VideoMeta | null> {
  const oembed = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`;
  try {
    const res = await fetch(oembed, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cf: { cacheTtl: 3600 },
    } as RequestInit);
    if (res.ok) {
      const json = (await res.json()) as { title: string; thumbnail_url: string };
      return {
        title: json.title,
        // YouTube Shorts 所有缩略图都是 3 帧拼接的，改 sddefault / mqdefault 都一样
        // 保持 hqdefault 即可（最清晰的拼接版）
        coverImage: json.thumbnail_url,
        duration: undefined,
      };
    }
  } catch { /* YouTube oEmbed 偶发超时忽略 */ }
  // oEmbed 失败时兜底：sddefault.jpg（Shorts 可能返回单张，普通视频肯定返回单张）
  return {
    coverImage: `https://img.youtube.com/vi/${id}/sddefault.jpg`,
  };
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export async function GET(req: NextRequest) {
  const bili = req.nextUrl.searchParams.get("bilibiliUrl") || "";
  const yt = req.nextUrl.searchParams.get("youtubeUrl") || "";

  const parsedBili = parseBilibili(bili);
  const parsedYt = parseYouTube(yt);

  const [biliMeta, ytMeta] = await Promise.all([
    parsedBili ? fetchBilibiliMeta(parsedBili.bvid) : Promise.resolve(null),
    parsedYt ? fetchYouTubeMeta(parsedYt.id) : Promise.resolve(null),
  ]);

  return NextResponse.json({
    bilibili: biliMeta,
    youtube: ytMeta,
  });
}
