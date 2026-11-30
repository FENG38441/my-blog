"use client";

/**
 * SmartVideoPlayer —— 根据视频数据自动选择渲染内核
 *
 * 判定顺序：
 *   1. video.bilibiliUrl / video.youtubeUrl 显式填写 → 用 PlatformVideoPlayer
 *   2. video.videoUrl 看起来像 B站/YouTube 链接 → 自动识别并转向 PlatformVideoPlayer
 *   3. 其他（mp4 / 任意 react-player 可播的源） → 回退原 VideoPlayer
 *
 * 这样老数据（videoUrl 是 mp4）完全不受影响；新数据/错填的平台链接自动切 Tab 播放器。
 */

import { useMemo } from "react";
import type { Video } from "@/lib/data";
import PlatformVideoPlayer from "./PlatformVideoPlayer";
import VideoPlayer from "./VideoPlayer";
import type { VideoPlatform } from "./PlatformVideoPlayer";

interface Props {
  video: Video;
}

/** 粗粒度判断：给定任意 URL 字符串，猜它是什么视频平台 */
function detectPlatform(url: string | undefined | null): VideoPlatform | null {
  if (!url) return null;
  const u = url.trim();
  if (!u) return null;

  // B站：含 BV 号 或 bilibili.com / b23.tv / player.bilibili.com
  if (/BV[0-9A-Za-z]{10}/.test(u)) return "bilibili";
  if (
    /bilibili\.com|b23\.tv|player\.bilibili\.com/i.test(u)
  )
    return "bilibili";

  // YouTube：含 youtube.com / youtu.be / youtube-nocookie.com
  if (/youtu\.?be/i.test(u)) return "youtube";

  return null;
}

export default function SmartVideoPlayer({ video }: Props) {
  const { bilibiliUrl, youtubeUrl, videoUrl } = video;

  // 最终给 PlatformVideoPlayer 的两个链接（可能来自显式字段，也可能来自 videoUrl 自动分流）
  const { bili, yt } = useMemo(() => {
    let b = bilibiliUrl?.trim() || "";
    let y = youtubeUrl?.trim() || "";

    // 若显式字段没填，但 videoUrl 看起来像某平台 → 自动分流
    if (!b && !y && videoUrl) {
      const platform = detectPlatform(videoUrl);
      if (platform === "bilibili") b = videoUrl;
      else if (platform === "youtube") y = videoUrl;
    }

    return { bili: b, yt: y };
  }, [bilibiliUrl, youtubeUrl, videoUrl]);

  // 判定是否走 PlatformVideoPlayer 分支
  const hasPlatformLink = !!bili || !!yt;

  if (hasPlatformLink) {
    return (
      <PlatformVideoPlayer
        bilibiliUrl={bili}
        youtubeUrl={yt}
        coverImage={video.coverImage}
        bilibiliAid={video.bilibiliAid}
        bilibiliCid={video.bilibiliCid}
      />
    );
  }

  // 回退：原 VideoPlayer（react-player），兼容 mp4 / hls / 等
  return <VideoPlayer url={videoUrl} poster={video.coverImage} />;
}
