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
}

interface SharePlatform {
  key: string;
  name: string;
  color: string;
  buildUrl?: (url: string, title: string) => string;
}

const SHARE_PLATFORMS: SharePlatform[] = [
  {
    key: "whatsapp",
    name: "WhatsApp",
    color: "#25D366",
    buildUrl: (url, title) =>
      `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
  },
  {
    key: "facebook",
    name: "Facebook",
    color: "#1877F2",
    buildUrl: (url) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    key: "x",
    name: "X",
    color: "#000000",
    buildUrl: (url, title) =>
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  },
  {
    key: "linkedin",
    name: "LinkedIn",
    color: "#0A66C2",
    buildUrl: (url) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  },
  {
    key: "wechat",
    name: "微信",
    color: "#07C160",
  },
];

export default function ActionBar({ workId, sharePath, title, kind }: Props) {
  const { t } = useI18n();
  const prefix = kind === "video" ? "video" : "articles";

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [disliked, setDisliked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [shareOpen, setShareOpen] = useState(false);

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

  const toggleShare = () => {
    setShareOpen((v) => !v);
  };

  const openShare = (p: SharePlatform) => {
    const url = `${window.location.origin}${sharePath}`;
    setShareOpen(false);
    if (!p.buildUrl) {
      // 微信：复制链接
      try {
        navigator.clipboard
          .writeText(url)
          .then(() => showToast(t(`${prefix}.linkCopied`)))
          .catch(() => window.prompt(t(`${prefix}.share`), url));
      } catch {
        window.prompt(t(`${prefix}.share`), url);
      }
      return;
    }
    window.open(p.buildUrl(url, title), "_blank", "noopener,noreferrer,width=600,height=520");
  };

  // globals.css 覆盖了 .dark .text-gray-* 用 !important，这里用 inline style 保证颜色可控
  const btnTextColor = { color: "var(--tw-text-primary)" } as const;

  // 按钮组：移动端横排（放在内容上方），桌面竖排（放在内容左侧）
  const containerCls =
    "relative flex flex-row gap-2 md:flex-col md:gap-3";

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
      <div className="relative">
        <button
          type="button"
          onClick={toggleShare}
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

        {shareOpen && (
          <div className="absolute z-40 top-full mt-2 right-0 md:right-auto md:left-full md:top-0 md:mt-0 md:ml-2 w-44 rounded-xl border border-gray-200 dark:border-[#3B3B3B] bg-white dark:bg-[#1F1F1F] shadow-lg p-1.5">
            {SHARE_PLATFORMS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => openShare(p)}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-[#383838] transition-colors text-left"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="text-sm" style={btnTextColor}>{p.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
