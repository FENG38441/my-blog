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
}

async function fetchBilibiliMeta(bvid: string): Promise<VideoMeta | null> {
  const res = await fetch(`${BILI_API}?bvid=${bvid}`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; BlogBot/1.0)",
      Referer: "https://www.bilibili.com/",
    },
    cf: { cacheTtl: 3600 },
  } as RequestInit);
  if (!res.ok) return null;
  const json = (await res.json()) as { code: number; data?: { title: string; pic: string; duration: number } };
  if (json?.code !== 0 || !json.data) return null;
  const d = json.data;
  return {
    title: d.title,
    coverImage: d.pic?.replace(/^http:/, "https:"),
    duration: formatDuration(d.duration),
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
