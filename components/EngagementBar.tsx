"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/LanguageProvider";

interface Comment {
  id: string;
  login: string;
  name: string;
  avatar: string;
  content: string;
  date: string;
}

export default function EngagementBar({ workId }: { workId: string }) {
  const { t } = useI18n();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [views, setViews] = useState<number | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [comment, setComment] = useState("");
  const [authed, setAuthed] = useState<null | { visitor: boolean; avatar?: string; name?: string }>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json() as Promise<{ visitor?: { avatar?: string; name?: string }; creator?: unknown }>)
      .then((d) =>
        setAuthed({
          visitor: !!d.visitor || !!d.creator,
          avatar: (d.visitor?.avatar as string) || "",
          name: (d.visitor?.name as string) || "",
        })
      )
      .catch(() => setAuthed(null));

    fetch(`/api/works/${workId}/like`)
      .then((r) => r.json() as Promise<{ liked?: unknown; count?: number }>)
      .then((d) => {
        setLiked(!!d.liked);
        setLikeCount(d.count || 0);
      })
      .catch(() => {});

    // 打开详情页即记录一次浏览（服务端按 cookie 去重），并回显浏览次数
    fetch(`/api/works/${workId}/view`, { method: "POST" })
      .then((r) => r.json() as Promise<{ views?: number }>)
      .then((d) => {
        if (typeof d.views === "number") setViews(d.views);
      })
      .catch(() => {});

    fetch(`/api/works/${workId}/comments`)
      .then((r) => r.json() as Promise<{ comments?: { id: string; login: string; name: string; avatar: string; content: string; date: string }[] }>)
      .then((d) => setComments(d.comments || []))
      .catch(() => {});
  }, [workId]);

  const toggleLike = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/works/${workId}/like`, { method: "POST" });
      if (res.ok) {
        const d = await res.json() as { liked?: unknown; count?: number };
        setLiked(!!d.liked);
        setLikeCount(d.count || 0);
      } else if (res.status === 401) {
        alert(t("likeAlert"));
      }
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/works/${workId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: comment.trim() }),
      });
      if (res.ok) {
        const d = await res.json() as { comment: { id: string; login: string; name: string; avatar: string; content: string; date: string } };
        setComments((c) => [d.comment, ...c]);
        setComment("");
      } else if (res.status === 401) {
        alert(t("commentLoginPre") + t("commentLogin") + t("commentLoginPost"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow p-4 sm:p-6 border border-gray-100 dark:border-gray-700">
      <div className="flex flex-wrap items-center gap-4 mb-6">
        {views !== null && (
          <span
            className="flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
            title={t("stat.views")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            {t("stat.views")} {views.toLocaleString()}
          </span>
        )}
        <button
          onClick={toggleLike}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            liked
              ? "bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-400"
              : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
          </svg>
          {t("like", { n: likeCount })}
        </button>
      </div>

      <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
        {t("comments", { n: comments.length })}
      </h2>

      {authed?.visitor ? (
        <form onSubmit={submitComment} className="mb-6 flex gap-3">
          {/* 当前用户头像 */}
          {authed.avatar ? (
            <img
              src={authed.avatar}
              alt={authed.name || ""}
              width={40}
              height={40}
              className="w-10 h-10 rounded-full shrink-0 object-cover bg-gray-200 dark:bg-gray-700"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <span className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm font-medium shrink-0">
              {(authed.name || "U").slice(0, 1)}
            </span>
          )}
          {/* 输入框 + 发送按钮 */}
          <div className="flex-1 relative">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              placeholder={t("commentPh")}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 pr-28 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-primary/70 resize-none"
            />
            <button
              type="submit"
              disabled={busy || !comment.trim()}
              className="absolute right-2 bottom-2 px-2.5 py-1 text-[11px] rounded-md bg-primary text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity leading-none"
            >
              {busy ? "…" : t("commentSubmit")}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          {t("commentLoginPre")}
          <Link href="/login" className="text-primary underline mx-1">
            {t("nav.login")}
          </Link>
          {t("commentLoginPost")}
        </div>
      )}

      <div className="space-y-4">
        {comments.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400">{t("commentEmpty")}</p>
        )}
        {comments.map((c) => (
          <div key={c.id} className="flex gap-3">
            {c.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- 头像来源多样（R2/GitHub/Gitee），
              // Next.js Image 的 remotePatterns 无法覆盖所有动态域名，用原生 <img> + onError 兜底更稳
              <img
                src={c.avatar}
                alt={c.name}
                width={36}
                height={36}
                className="rounded-full shrink-0 object-cover bg-gray-200 dark:bg-gray-700"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                  const fallback = document.createElement("span");
                  fallback.className =
                    "w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm shrink-0";
                  fallback.textContent = c.name.slice(0, 1);
                  (e.currentTarget as HTMLImageElement).parentNode?.replaceChild(
                    fallback,
                    e.currentTarget
                  );
                }}
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm shrink-0">
                {c.name.slice(0, 1)}
              </span>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-800 dark:text-gray-100">{c.name}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{c.date}</span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-wrap">
                {c.content}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
