"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/LanguageProvider";

interface Props {
  workId: string;
  /** 分享链接路径，如 /works/articles/xxx 或 /videos/xxx */
  sharePath: string;
  title: string;
  /** 内容类型，决定 i18n 文案前缀（articles / video） */
  kind: "article" | "video";
  /** 按钮排列方向：vertical（左侧悬浮竖排）/ horizontal（贴推荐卡片横排） */
  layout?: "vertical" | "horizontal";
}

export default function ActionBar({ workId, sharePath, title, kind, layout = "vertical" }: Props) {
  const { t } = useI18n();
  const prefix = kind === "video" ? "video" : "articles";

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [disliked, setDisliked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch(`/api/works/${workId}/like`)
      .then((r) => r.json() as Promise<{ liked?: unknown; count?: number }>)
      .then((d) => {
        setLiked(!!d.liked);
        setLikeCount(d.count || 0);
      })
      .catch(() => {});

    try {
      if (localStorage.getItem(`dislike:${workId}`) === "1") setDisliked(true);
    } catch {
      /* localStorage 不可用时忽略 */
    }
  }, [workId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 1600);
  };

  const toggleLike = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/works/${workId}/like`, { method: "POST" });
      if (res.ok) {
        const d = await res.json() as { liked?: unknown; count?: number };
        const nextLiked = !!d.liked;
        setLiked(nextLiked);
        setLikeCount(d.count || 0);
        if (nextLiked) {
          setDisliked(false);
          try { localStorage.removeItem(`dislike:${workId}`); } catch { /* ignore */ }
        }
      } else if (res.status === 401) {
        alert(t("likeAlert"));
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleDislike = async () => {
    if (busy) return;
    const next = !disliked;
    setDisliked(next);
    try {
      if (next) localStorage.setItem(`dislike:${workId}`, "1");
      else localStorage.removeItem(`dislike:${workId}`);
    } catch {
      /* localStorage 不可用时忽略 */
    }

    // 与点赞互斥：若之前已点赞，切到不喜欢时取消点赞
    if (next && liked) {
      setBusy(true);
      try {
        const res = await fetch(`/api/works/${workId}/like`, { method: "POST" });
        if (res.ok) {
          const d = await res.json() as { liked?: unknown; count?: number };
          setLiked(!!d.liked);
          setLikeCount(d.count || 0);
        }
      } catch {
        /* 请求失败时忽略 */
      } finally {
        setBusy(false);
      }
    }
  };

  const share = async () => {
    const url = `${window.location.origin}${sharePath}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t(`${prefix}.linkCopied`));
    } catch {
      window.prompt(t(`${prefix}.share`), url);
    }
  };

  // globals.css 覆盖了 .dark .text-gray-* 用 !important，这里用 inline style 保证颜色可控
  const btnTextColor = { color: "var(--tw-text-primary)" } as const;

  // 根据 layout 选容器定位：
  // vertical: 左侧悬浮，仅在 < md 屏宽显示（md+ 用横排贴推荐栏）
  // horizontal: 贴在 aside 推荐栏左侧，md+ 断点显示
  const containerCls =
    layout === "horizontal"
      ? "hidden md:flex absolute right-full top-1/2 -translate-y-1/2 mr-2 z-30 flex-row gap-2"
      : "md:hidden flex absolute left-4 top-1/2 -translate-y-1/2 z-30 flex-col gap-3";

  const btnBase =
    "relative w-12 h-12 rounded-xl flex items-center justify-center border transition-colors " +
    "bg-white dark:bg-[#2C2C2C] border-gray-200 dark:border-[#3B3B3B] " +
    "hover:bg-gray-50 dark:hover:bg-[#383838]";

  return (
    <div className={containerCls}>
      {toast && (
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-black/80 text-white text-xs px-2.5 py-1.5">
          {toast}
        </div>
      )}

      {/* 喜欢此类内容 */}
      <button
        type="button"
        onClick={toggleLike}
        aria-label={t(`${prefix}.likeThis`)}
        title={t(`${prefix}.likeThis`)}
        style={btnTextColor}
        className={`${btnBase} ${liked ? "!text-primary !border-primary" : ""}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
          <path d="M7 11l4.5-8a2.5 2.5 0 0 1 4.4 2.3L14.8 9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7z" />
        </svg>
        {likeCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] leading-[18px] text-center">
            {likeCount > 99 ? "99+" : likeCount}
          </span>
        )}
      </button>

      {/* 不喜欢此类内容 */}
      <button
        type="button"
        onClick={toggleDislike}
        aria-label={t(`${prefix}.dislikeThis`)}
        title={t(`${prefix}.dislikeThis`)}
        style={btnTextColor}
        className={`${btnBase} ${disliked ? "!text-primary !border-primary" : ""}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill={disliked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 2h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3" />
          <path d="M17 13l-4.5 8a2.5 2.5 0 0 1-4.4-2.3L9.2 15H5a2 2 0 0 1-2-2.3l1.2-7A2 2 0 0 1 6.2 4H17z" />
        </svg>
      </button>

      {/* 分享 */}
      <button
        type="button"
        onClick={share}
        aria-label={t(`${prefix}.share`)}
        title={t(`${prefix}.share`)}
        style={btnTextColor}
        className={btnBase}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
          <path d="M12 3v12" />
          <path d="M8 7l4-4 4 4" />
        </svg>
      </button>
    </div>
  );
}
