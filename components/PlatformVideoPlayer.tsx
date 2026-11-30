"use client";

/**
 * PlatformVideoPlayer —— B站 / YouTube 双平台 Tab 播放器（固定 16:9）
 *
 * 功能一览：
 *   1) B站链接 + YouTube 链接双输入，自动解析视频 ID 生成嵌入 iframe
 *   2) 固定 16:9 横版容器
 *   3) 只填一个平台链接时自动隐藏对应 Tab
 *   4) 响应式：手机端自动适配、电脑端居中
 *   5) 安全：XSS 过滤、仅允许这两个平台 ID，iframe src 由白名单重建
 *   6) 每个平台下方带"前往原平台观看"跳转链接
 *
 * 调用示例：
 *   <PlatformVideoPlayer
 *     bilibiliUrl="https://www.bilibili.com/video/BV1GJ411x7h7"
 *     youtubeUrl="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
 *   />
 */

import { useMemo, useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { parseBilibili, parseYouTube } from "@/lib/video-parser";

export type VideoPlatform = "bilibili" | "youtube";

export interface PlatformVideoPlayerProps {
  /** B 站视频链接（任意格式均可，组件内部自动解析） */
  bilibiliUrl?: string;
  /** YouTube 视频链接 */
  youtubeUrl?: string;
  /** 初始激活平台，默认优先 bilibili 再 youtube */
  defaultPlatform?: VideoPlatform;
  /** 封面图（手机端 B站无法 iframe 嵌入时降级为封面卡片） */
  coverImage?: string;
  /** B站 aid（已持久化时直接传入，免 preview 请求） */
  bilibiliAid?: number;
  /** B站 cid */
  bilibiliCid?: number;
  /** 额外容器 className */
  className?: string;
}

interface ParsedVideo {
  platform: VideoPlatform;
  id: string;
  embedSrc: string;
  watchUrl: string;
}

/* ======================== 安全 iframe src 生成 ======================== */

function buildBilibiliEmbed(bvid: string, aid?: number, cid?: number): string {
  // 仅传 bvid 会黑屏：外链播放器必须带 aid/cid 才能拉到视频流，isOutside=true 标记站外引用
  const params = [`isOutside=true`, `bvid=${encodeURIComponent(bvid)}`];
  if (aid) params.push(`aid=${aid}`);
  if (cid) params.push(`cid=${cid}`);
  params.push(`p=1`, `high_quality=1`, `danmaku=0`);
  return `https://player.bilibili.com/player.html?${params.join("&")}`;
}

function buildBilibiliWatch(bvid: string): string {
  return `https://www.bilibili.com/video/${bvid}`;
}

function buildYouTubeEmbed(id: string): string {
  const params = [`rel=0`];
  return `https://www.youtube.com/embed/${encodeURIComponent(id)}?${params.join("&")}`;
}

function buildYouTubeWatch(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/* ======================== 主组件 ======================== */

export default function PlatformVideoPlayer({
  bilibiliUrl = "",
  youtubeUrl = "",
  defaultPlatform,
  coverImage = "",
  bilibiliAid,
  bilibiliCid,
  className = "",
}: PlatformVideoPlayerProps) {
  const parsedBili = useMemo<ParsedVideo | null>(() => {
    const r = parseBilibili(bilibiliUrl);
    if (!r) return null;
    return {
      platform: "bilibili",
      id: r.bvid,
      embedSrc: buildBilibiliEmbed(r.bvid),
      watchUrl: buildBilibiliWatch(r.bvid),
    };
  }, [bilibiliUrl]);

  const parsedYt = useMemo<ParsedVideo | null>(() => {
    const r = parseYouTube(youtubeUrl);
    if (!r) return null;
    return {
      platform: "youtube",
      id: r.id,
      embedSrc: buildYouTubeEmbed(r.id),
      watchUrl: buildYouTubeWatch(r.id),
    };
  }, [youtubeUrl]);

  const available = useMemo<ParsedVideo[]>(() => {
    const list: ParsedVideo[] = [];
    if (parsedBili) list.push(parsedBili);
    if (parsedYt) list.push(parsedYt);
    return list;
  }, [parsedBili, parsedYt]);

  const initialPlatform: VideoPlatform =
    defaultPlatform && available.some((p) => p.platform === defaultPlatform)
      ? defaultPlatform
      : available[0]?.platform ?? "bilibili";

  const [platform, setPlatform] = useState<VideoPlatform>(initialPlatform);

  // 手机端检测：B站 mbplayer.html 硬编码 Referer 白名单（*.bilibili.com、*.baidu.com 等），
  // 我们的域名 bfbrion.top 不在里面 → 手机端 B站 iframe 永远黑屏，必须降级为封面卡片 + 跳转。
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const uaMobile = /Mobi|Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
    const mmMobile = window.matchMedia?.("(max-width: 767px)").matches ?? false;
    setIsMobile(uaMobile || mmMobile);
  }, []);

  const ensurePlatform = useCallback(
    (next: VideoPlatform) => {
      if (available.some((p) => p.platform === next)) setPlatform(next);
      else if (available[0]) setPlatform(available[0].platform);
    },
    [available]
  );

  const current = useMemo(
    () => available.find((p) => p.platform === platform) ?? null,
    [available, platform]
  );

  // B站视频需要 aid/cid 才能拉到视频流（只用 bvid 会黑屏），竖版 Story 则无法嵌入。
  // 运行时从 preview API 一并获取 aid/cid/isStory，用于构建正确的外链 URL 或降级为封面卡片。
  const [biliMeta, setBiliMeta] = useState<{
    aid?: number;
    cid?: number;
    isStory?: boolean;
  } | null>(
    bilibiliAid != null && bilibiliCid != null
      ? { aid: bilibiliAid, cid: bilibiliCid }
      : null
  );

  useEffect(() => {
    if (!parsedBili) {
      setBiliMeta(null);
      return;
    }
    // 已持久化 aid+cid → 直接用，跳过 preview 请求（老数据无 aid/cid 才兜底请求）
    if (bilibiliAid != null && bilibiliCid != null) {
      setBiliMeta({ aid: bilibiliAid, cid: bilibiliCid });
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/works/preview?bilibiliUrl=${encodeURIComponent(bilibiliUrl)}`
        );
        if (!res.ok) {
          if (!cancelled) setBiliMeta({});
          return;
        }
        const json = (await res.json()) as {
          bilibili?: { aid?: number; cid?: number; isStory?: boolean };
        };
        if (!cancelled) setBiliMeta(json.bilibili || {});
      } catch {
        if (!cancelled) setBiliMeta({});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bilibiliUrl, parsedBili, bilibiliAid, bilibiliCid]);

  const finalEmbedSrc = useMemo(() => {
    if (!current) return "";
    if (current.platform === "bilibili") {
      return buildBilibiliEmbed(current.id, biliMeta?.aid, biliMeta?.cid);
    }
    return current.embedSrc;
  }, [current, biliMeta]);

  // 可用平台变化时自动校正
  useMemo(() => {
    if (available.length === 0) return;
    if (!available.some((p) => p.platform === platform)) {
      setPlatform(available[0].platform);
    }
  }, [available, platform]);

  /* ---------- 渲染 ---------- */

  if (available.length === 0) {
    return (
      <div
        className={`rounded-xl bg-gray-100 dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-600 p-6 text-center text-sm text-gray-500 dark:text-gray-400 ${className}`}
      >
        请提供 B 站或 YouTube 视频链接
      </div>
    );
  }

  const isBiliActive = available.some((p) => p.platform === "bilibili");
  const isYtActive = available.some((p) => p.platform === "youtube");

  // B站横版视频需要 aid/cid 才能播放，检测期间先显示加载态，避免无 aid/cid 的 iframe 黑屏
  const isBiliLoading = current?.platform === "bilibili" && biliMeta === null;

  // 核心判定：当前是 B站 + 手机端 → 必须降级（B站 mbplayer.html Referer 白名单不含本站域名）
  const isMobileBili = current?.platform === "bilibili" && isMobile;

  return (
    <div className={`w-full ${className}`}>
      {/* Tab 切换 */}
      {available.length > 1 && (
        <div className="mb-3">
          <div
            role="tablist"
            aria-label="视频平台"
            className="inline-flex items-center rounded-lg bg-gray-100 dark:bg-gray-800 p-1 gap-1"
          >
            {isBiliActive && (
              <button
                role="tab"
                aria-selected={platform === "bilibili"}
                onClick={() => ensurePlatform("bilibili")}
                className={`min-h-[36px] min-w-[56px] px-3 sm:px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  platform === "bilibili"
                    ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                B 站
              </button>
            )}
            {isYtActive && (
              <button
                role="tab"
                aria-selected={platform === "youtube"}
                onClick={() => ensurePlatform("youtube")}
                className={`min-h-[36px] min-w-[56px] px-3 sm:px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  platform === "youtube"
                    ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                YouTube
              </button>
            )}
          </div>
        </div>
      )}

      {/* 16:9 固定容器 */}
      <div className="relative w-full overflow-hidden rounded-xl bg-black shadow-sm" style={{ paddingBottom: "56.25%" }}>
        {current ? (
          isMobileBili ? (
            /* 手机端 B站降级：封面卡片 + 跳转按钮（B站 mbplayer.html 白名单不含本站域名） */
            coverImage ? (
              <a
                href={current.watchUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="absolute inset-0 group"
              >
                <Image
                  src={coverImage}
                  alt="视频封面"
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1024px) 600px, 800px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  unoptimized
                />
                {/* 半透明遮罩 + 播放图标 + 提示文字 */}
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex flex-col items-center justify-center gap-3">
                  <span className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="#00A1D6">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span className="text-white text-sm font-medium drop-shadow">
                    点击前往 B 站观看
                  </span>
                </div>
              </a>
            ) : (
              <a
                href={current.watchUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80 bg-gradient-to-br from-gray-900 to-gray-800"
              >
                <svg width="40" height="40" viewBox="0 0 24 24" fill="#00A1D6">
                  <path d="M8 5v14l11-7z" />
                </svg>
                <span className="text-sm">点击前往 B 站观看</span>
              </a>
            )
          ) : isBiliLoading ? (
            /* B站横版视频：等待 aid/cid 返回，避免无 aid/cid 的 iframe 黑屏 */
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-gray-400 text-sm">
              <span className="inline-block w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
              加载中…
            </div>
          ) : (
            <iframe
              key={`${current.platform}-${current.id}`}
              src={finalEmbedSrc}
              title={`${current.platform === "bilibili" ? "Bilibili" : "YouTube"} video player`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              referrerPolicy={current.platform === "bilibili" ? "no-referrer" : "strict-origin-when-cross-origin"}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                border: 0,
                display: "block",
              }}
            />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
            请提供视频链接
          </div>
        )}
      </div>

      {/* 跳转原平台 */}
      {current && (
        <div className="mt-3 text-center">
          <a
            href={current.watchUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 hover:underline"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
            前往{current.platform === "bilibili" ? "B 站" : "YouTube"}原平台观看
          </a>
        </div>
      )}
    </div>
  );
}
