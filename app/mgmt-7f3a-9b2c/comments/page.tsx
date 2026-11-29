"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface AdminComment {
  id: string;
  workId: string;
  workTitle: string;
  workType: "video" | "article";
  workSlug: string | null;
  login: string;
  name: string;
  avatar: string;
  content: string;
  createdAt: string;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return iso.slice(0, 10);
  }
}

export default function AdminCommentsPage() {
  const { t } = useI18n();
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminComment | null>(null);

  const fetchComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/comments?limit=200");
      if (res.status === 401 || res.status === 403) {
        setError("forbidden");
        return;
      }
      if (!res.ok) throw new Error("加载失败");
      const data = await res.json();
      setComments(data.comments || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
      if (res.status === 401 || res.status === 403) {
        setError("forbidden");
        return;
      }
      if (!res.ok) throw new Error("删除失败");
      setComments((prev) => prev.filter((c) => c.id !== id));
      setPendingDelete(null);
    } catch (e) {
      alert(e instanceof Error ? e.message : "删除失败");
    } finally {
      setDeletingId(null);
    }
  };

  if (error === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
        <div className="text-center max-w-md p-5 sm:p-8 bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-xl sm:text-2xl font-bold mb-2">无权限</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">仅创作者可访问评论管理。</p>
        </div>
      </div>
    );
  }

  const total = comments.length;

  return (
    <div>
      <div className="flex items-center justify-between mb-5 sm:mb-6 gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">{t("mgmt.commentsTitle")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 mt-1">{t("mgmt.commentsDesc")}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500">
            共 <span className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">{total}</span> 条
          </span>
          <button
            onClick={fetchComments}
            className="px-3 py-2 text-sm border rounded hover:bg-white dark:hover:bg-gray-700 min-h-[40px]"
          >
            刷新
          </button>
        </div>
      </div>

      {loading && <div className="text-center py-12 text-gray-500 dark:text-gray-400 dark:text-gray-500">加载中...</div>}
      {error && !loading && <div className="text-center py-12 text-red-500">{error}</div>}

      {!loading && comments.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400 dark:text-gray-500">{t("mgmt.emptyComments")}</div>
      )}

      {!loading && comments.length > 0 && (
        <div className="space-y-3 sm:space-y-4">
          {comments.map((c) => {
            const workHref =
              c.workType === "article" && c.workSlug
                ? `/works/articles/${c.workSlug}`
                : `/videos/${c.workId}`;
            return (
              <div key={c.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Image
                    src={c.avatar}
                    alt={c.name}
                    width={40}
                    height={40}
                    unoptimized
                    className="rounded-full object-cover shrink-0 bg-gray-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="min-w-0">
                        <span className="font-medium">{c.name}</span>
                        <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">@{c.login}</span>
                      </div>
                      <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-200 break-words whitespace-pre-wrap">{c.content}</p>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                      <Link
                        href={workHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 hover:text-gray-700 truncate max-w-[60%]"
                      >
                        📄 {c.workTitle}
                      </Link>
                      <button
                        onClick={() => setPendingDelete(c)}
                        disabled={deletingId === c.id}
                        className="text-xs px-3 py-1.5 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded hover:bg-red-100 dark:hover:bg-red-900/50 disabled:opacity-50 min-h-[32px]"
                      >
                        {deletingId === c.id ? "删除中..." : t("mgmt.deleteComment")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 删除二次确认弹窗（高危操作防护） */}
      {pendingDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-gray-800 sm:rounded-lg rounded-t-xl p-5 sm:p-6 w-full sm:max-w-sm">
            <h3 className="text-lg font-bold mb-2">{t("adminWorks.confirmDelete")}</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm sm:text-base">
              {t("mgmt.confirmDeleteComment")}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4 line-clamp-2 break-words">{pendingDelete.content}</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2.5 border rounded hover:bg-gray-100 dark:hover:bg-gray-700 min-h-[44px] flex-1 sm:flex-none"
              >
                {t("adminWorks.cancel")}
              </button>
              <button
                onClick={handleDelete}
                disabled={deletingId === pendingDelete.id}
                className="px-4 py-2.5 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 min-h-[44px] flex-1 sm:flex-none"
              >
                {t("adminWorks.confirmDelete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
