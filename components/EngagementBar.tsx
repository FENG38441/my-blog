"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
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
  const [authed, setAuthed] = useState<null | { visitor: boolean; avatar?: string; name?: string; login?: string; creator?: boolean }>(null);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json() as Promise<{ visitor?: { avatar?: string; name?: string; login?: string }; creator?: unknown }>)
      .then((d) =>
        setAuthed({
          visitor: !!d.visitor || !!d.creator,
          creator: !!d.creator,
          avatar: (d.visitor?.avatar as string) || "",
          name: (d.visitor?.name as string) || "",
          login: (d.visitor?.login as string) || "",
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

  const deleteComment = async (commentId: string) => {
    if (!confirm("确定删除这条评论吗？")) return;
    setDeletingId(commentId);
    try {
      const res = await fetch(`/api/works/${workId}/comments/${commentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setComments((cs) => cs.filter((c) => c.id !== commentId));
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "删除失败");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const canDelete = (c: Comment): boolean => {
    if (!authed) return false;
    if (authed.creator) return true;
    return !!authed.login && authed.login === c.login;
  };

  return (
    <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl shadow p-2 sm:p-3 border border-gray-100 dark:border-gray-700">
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

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 sm:gap-6">
        {/* 左栏：评论输入区（独立固定宽度） */}
        <div className="order-2 md:order-1">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">
            {t("comments", { n: comments.length })}
          </h2>

          {authed?.visitor ? (
            <form onSubmit={submitComment} className="flex gap-1.5">
              <Avatar
                src={authed.avatar}
                alt={authed.name}
                fallback={authed.name}
                size={32}
                onClick={authed.avatar ? () => window.open(authed.avatar!, "_blank") : undefined}
                title={authed.avatar ? "查看原图" : undefined}
              />
              <div className="flex-1 relative">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder={t("commentPh")}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 pr-24 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary dark:focus:ring-primary/70 resize-none"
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
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {t("commentLoginPre")}
              <Link href="/login" className="text-primary underline mx-1">
                {t("nav.login")}
              </Link>
              {t("commentLoginPost")}
            </div>
          )}
        </div>

        {/* 右栏：评论列表 */}
        <div className="order-1 md:order-2 space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {comments.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t("commentEmpty")}</p>
          )}
          {comments.map((c) => (
          <div key={c.id} className="flex gap-1.5">
            <Avatar
              src={c.avatar}
              alt={c.name}
              fallback={c.name}
              size={28}
              onClick={c.avatar ? () => window.open(c.avatar!, "_blank") : undefined}
              title={c.avatar ? "查看原图" : undefined}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                {(() => {
                  const isMe = authed?.login && authed.login === c.login;
                  const href = isMe ? "/profile" : `/u/${encodeURIComponent(c.name)}`;
                  return (
                    <Link
                      href={href}
                      className="text-sm font-medium text-gray-800 dark:text-gray-100 hover:text-primary hover:underline"
                    >
                      {c.name}
                    </Link>
                  );
                })()}
                <span className="text-xs text-gray-500 dark:text-gray-400">{c.date}</span>
                {canDelete(c) && (
                  <button
                    type="button"
                    onClick={() => deleteComment(c.id)}
                    disabled={deletingId === c.id}
                    className="ml-auto text-[11px] text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-40"
                    title="删除这条评论"
                  >
                    {deletingId === c.id ? "…" : "删除"}
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-wrap break-words overflow-wrap-anywhere">
                {c.content}
              </p>
            </div>
          </div>
        ))}
        </div>
      </div>
    </div>
  );
}
