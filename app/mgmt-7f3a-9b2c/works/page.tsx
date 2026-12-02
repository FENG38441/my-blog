"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import MarkdownEditor from "@/components/MarkdownEditor";
export const runtime = "edge";


interface AdminWork {
  id: string;
  type: "video" | "article";
  title: string;
  slug?: string;
  description?: string;
  coverImage?: string;
  videoUrl?: string;
  bilibiliUrl?: string;
  youtubeUrl?: string;
  bilibiliAid?: number;
  bilibiliCid?: number;
  duration?: string;
  content?: string;
  category?: string;
  subCategory?: string;
  tags?: string[];
  date: string;
  status: string;
  owner?: string;
}

const STATUS_COLORS: Record<string, string> = {
  published: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300",
  draft: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300",
  unpublished: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400",
};

function statusLabel(status: string, t: (k: string) => string): string {
  const map: Record<string, string> = {
    published: t("adminWorks.published"),
    draft: t("adminWorks.draft"),
    unpublished: t("adminWorks.unpublished"),
  };
  return map[status] || status;
}

function statusColor(status: string): string {
  return STATUS_COLORS[status] || "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400";
}

export default function AdminWorksPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [works, setWorks] = useState<AdminWork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [editingWork, setEditingWork] = useState<AdminWork | null>(null);
  const [deletingWork, setDeletingWork] = useState<AdminWork | null>(null);
  const [creating, setCreating] = useState(false);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterStatus !== "all") params.set("status", filterStatus);
      if (filterType !== "all") params.set("type", filterType);
      const res = await fetch(`/api/admin/works?${params}`);
      if (res.status === 401 || res.status === 403) {
        setError("forbidden");
        return;
      }
      if (!res.ok) throw new Error(t("adminWorks.fetchFail"));
      const data = await res.json();
      setWorks(data.works || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("adminWorks.unknownError"));
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterType, t]);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  const handleStatusChange = async (work: AdminWork, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/works/${work.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.status === 401 || res.status === 403) {
        setError("forbidden");
        return;
      }
      if (!res.ok) throw new Error(t("adminWorks.actionFail"));
      setWorks((prev) =>
        prev.map((w) => (w.id === work.id ? { ...w, status: newStatus } : w))
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : t("adminWorks.actionFail"));
    }
  };

  const handleDelete = async () => {
    if (!deletingWork) return;
    try {
      const res = await fetch(`/api/admin/works/${deletingWork.id}`, {
        method: "DELETE",
      });
      if (res.status === 401 || res.status === 403) {
        setError("forbidden");
        return;
      }
      if (!res.ok) throw new Error(t("adminWorks.deleteFail"));
      setWorks((prev) => prev.filter((w) => w.id !== deletingWork.id));
      setDeletingWork(null);
    } catch (e) {
      alert(e instanceof Error ? e.message : t("adminWorks.deleteFail"));
    }
  };

  if (error === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
        <div className="text-center max-w-md p-5 sm:p-8 bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-xl sm:text-2xl font-bold mb-2">{t("adminWorks.accessDenied")}</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm sm:text-base">
            {t("adminWorks.accessDeniedDesc")}
          </p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 min-h-[44px]"
          >
            {t("adminWorks.backHome")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5 sm:mb-6 gap-3">
          <h1 className="text-xl sm:text-2xl font-bold">{t("adminWorks.title")}</h1>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-5 sm:mb-6">
          <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 py-1 no-scrollbar">
            <span className="text-sm text-gray-600 dark:text-gray-400 shrink-0">{t("adminWorks.statusLabel")}</span>
            {[
              { v: "all", l: t("adminWorks.all") },
              { v: "published", l: t("adminWorks.published") },
              { v: "draft", l: t("adminWorks.draft") },
              { v: "unpublished", l: t("adminWorks.unpublished") },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => setFilterStatus(o.v)}
                className={`shrink-0 px-3 py-1.5 text-sm rounded-full min-h-[36px] ${
                  filterStatus === o.v
                    ? "bg-blue-600 text-white"
                    : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border dark:border-gray-700"
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 py-1 no-scrollbar">
            <span className="text-sm text-gray-600 dark:text-gray-400 shrink-0">{t("adminWorks.typeLabel")}</span>
            {[
              { v: "all", l: t("adminWorks.all") },
              { v: "video", l: t("adminWorks.video") },
              { v: "article", l: t("adminWorks.article") },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => setFilterType(o.v)}
                className={`shrink-0 px-3 py-1.5 text-sm rounded-full min-h-[36px] ${
                  filterType === o.v
                    ? "bg-blue-600 text-white"
                    : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border dark:border-gray-700"
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>

        {loading && <div className="text-center py-12 text-gray-500 dark:text-gray-400">{t("adminWorks.loading")}</div>}
        {error && !loading && (
          <div className="text-center py-12 text-red-500">{error}</div>
        )}

        {!loading && works.length === 0 && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">{t("adminWorks.empty")}</div>
        )}

        {/* Works Grid */}
        {!loading && works.length > 0 && (
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {works.map((work) => (
              <WorkCard
                key={work.id}
                work={work}
                onEdit={() => setEditingWork(work)}
                onDelete={() => setDeletingWork(work)}
                onStatusChange={(s) => handleStatusChange(work, s)}
              />
            ))}
          </div>
        )}

      {/* Edit Modal */}
      {editingWork && (
        <EditModal
          work={editingWork}
          onClose={() => setEditingWork(null)}
          onSave={async (updated) => {
            try {
              const res = await fetch(`/api/admin/works/${updated.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updated),
              });
              if (res.status === 401 || res.status === 403) {
                setError("forbidden");
                return;
              }
              if (!res.ok) throw new Error(t("adminWorks.saveFail"));
              setWorks((prev) =>
                prev.map((w) => (w.id === updated.id ? { ...w, ...updated } : w))
              );
              setEditingWork(null);
            } catch (e) {
              alert(e instanceof Error ? e.message : t("adminWorks.saveFail"));
            }
          }}
        />
      )}

      {/* Create Modal */}
      {creating && (
        <CreateModal
          onClose={() => setCreating(false)}
          onSave={async (newWork) => {
            try {
              const res = await fetch("/api/admin/works", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newWork),
              });
              if (res.status === 401 || res.status === 403) {
                setError("forbidden");
                return;
              }
              if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || "创建失败");
              }
              setCreating(false);
              await fetchWorks();
            } catch (e) {
              alert(e instanceof Error ? e.message : "创建失败");
            }
          }}
        />
      )}

      {/* Delete Confirm */}
      {deletingWork && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-gray-800 sm:rounded-lg rounded-t-xl p-5 sm:p-6 w-full sm:max-w-sm">
            <h3 className="text-lg font-bold mb-2">{t("adminWorks.confirmDelete")}</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm sm:text-base">
              {t("adminWorks.confirmDeleteDesc", { title: deletingWork.title })}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDeletingWork(null)}
                className="px-4 py-2.5 border rounded hover:bg-gray-100 dark:hover:bg-gray-700 min-h-[44px] flex-1 sm:flex-none"
              >
                {t("adminWorks.cancel")}
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2.5 bg-red-600 text-white rounded hover:bg-red-700 min-h-[44px] flex-1 sm:flex-none"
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

function WorkCard({
  work,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  work: AdminWork;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
}) {
  const { t } = useI18n();
  const statusInfo = {
    label: statusLabel(work.status, t),
    color: statusColor(work.status),
  };
  const link = work.type === "video"
    ? `/videos/${work.id}`
    : work.slug
    ? `/works/articles/${work.slug}`
    : "#";

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
      {work.coverImage && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className={`relative block aspect-video bg-gray-100 overflow-hidden ${
            link === "#" ? "cursor-default" : "cursor-pointer"
          }`}
          onClick={link === "#" ? (e) => e.preventDefault() : undefined}
        >
          <Image
            src={work.coverImage}
            alt={work.title}
            fill
            unoptimized
            className="object-cover"
            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
          />
        </a>
      )}
      <div className="p-3 sm:p-4">
        <div className="flex items-start justify-between mb-2 gap-2">
          <div className="min-w-0">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase">{work.type}</span>
            <h3 className="font-semibold line-clamp-2">{work.title}</h3>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded shrink-0 ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>

        {work.description && (
          <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-2">{work.description}</p>
        )}

        <div className="text-xs text-gray-400 dark:text-gray-500 mb-3">
          {work.date}
          {work.category && ` · ${work.category}`}
          {work.subCategory && ` / ${work.subCategory}`}
        </div>

        <div className="flex gap-1.5 sm:gap-2 flex-wrap">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-2 py-1.5 border rounded hover:bg-gray-50 dark:hover:bg-gray-700 min-h-[34px]"
          >
            {t("adminWorks.view")}
          </a>
          <button
            onClick={onEdit}
            className="text-xs px-2 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 min-h-[34px]"
          >
            {t("adminWorks.edit")}
          </button>
          {work.status === "published" ? (
            <button
              onClick={() => onStatusChange("unpublished")}
              className="text-xs px-2 py-1.5 bg-yellow-500 text-white rounded hover:bg-yellow-600 min-h-[34px]"
            >
              {t("adminWorks.unpublish")}
            </button>
          ) : work.status === "unpublished" ? (
            <button
              onClick={() => onStatusChange("published")}
              className="text-xs px-2 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 min-h-[34px]"
            >
              {t("adminWorks.republish")}
            </button>
          ) : (
            <button
              onClick={() => onStatusChange("published")}
              className="text-xs px-2 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 min-h-[34px]"
            >
              {t("adminWorks.publish")}
            </button>
          )}
          <button
            onClick={onDelete}
            className="text-xs px-2 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 min-h-[34px]"
          >
            {t("adminWorks.delete")}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({
  work,
  onClose,
  onSave,
}: {
  work: AdminWork;
  onClose: () => void;
  onSave: (updated: Partial<AdminWork>) => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<Partial<AdminWork>>({ ...work });
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  // 链接变化 → 自动拉元信息（debounce 800ms）
  useEffect(() => {
    if (work.type !== "video") return;
    const timer = setTimeout(async () => {
      const bili = (form.bilibiliUrl || "").trim();
      const yt = (form.youtubeUrl || "").trim();
      if (!bili && !yt) return;
      setPreviewing(true);
      try {
        const params = new URLSearchParams();
        if (bili) params.set("bilibiliUrl", bili);
        if (yt) params.set("youtubeUrl", yt);
        const res = await fetch(`/api/works/preview?${params}`);
        if (!res.ok) return;
        const json = await res.json();
        const meta = json.bilibili || json.youtube;
        if (!meta) return;
        setForm((prev) => {
          const next = { ...prev };
          if (!next.title && meta.title) next.title = meta.title;
          if (!next.coverImage && meta.coverImage) next.coverImage = meta.coverImage;
          if (!next.duration && meta.duration) next.duration = meta.duration;
          if (meta.aid != null) next.bilibiliAid = meta.aid;
          if (meta.cid != null) next.bilibiliCid = meta.cid;
          return next;
        });
      } finally {
        setPreviewing(false);
      }
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.bilibiliUrl, form.youtubeUrl, work.type]);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  // 上传独立封面图
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || t("publish.coverUploadFail"));
        return;
      }
      setForm((f) => ({ ...f, coverImage: data.url }));
    } catch {
      alert(t("publish.coverUploadFailNet"));
    } finally {
      setUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  // 从正文 Markdown 中提取所有图片地址（用于选择封面）
  const contentImages = Array.from(
    (form.content || "").matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)
  ).map((m) => m[1]);

  // 截取视频当前画面作为封面（在线截帧，视频与站点同源不会污染画布）
  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      setUploading(true);
      try {
        const fd = new FormData();
        fd.append("file", new File([blob], "cover.jpg", { type: "image/jpeg" }));
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(data.error || t("publish.coverUploadFail"));
          return;
        }
        setForm((f) => ({ ...f, coverImage: data.url }));
      } catch {
        alert(t("publish.coverUploadFailNet"));
      } finally {
        setUploading(false);
      }
    }, "image/jpeg", 0.85);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-white dark:bg-gray-800 sm:rounded-lg rounded-t-xl p-5 sm:p-6 w-full max-h-[94vh] overflow-y-auto sm:max-w-3xl">
        <h3 className="text-lg font-bold mb-4">{t("adminWorks.editTitle")}</h3>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.titleLabel")}</label>
            <input
              type="text"
              value={form.title || ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.descLabel")}</label>
            <textarea
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 text-sm sm:text-base"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.coverUrlLabel")}</label>
            {work.type === "video" && form.videoUrl && (
              <div className="mb-2">
                <video
                  ref={videoRef}
                  src={form.videoUrl}
                  controls
                  preload="metadata"
                  playsInline
                  className="w-full max-w-xs rounded-md border border-gray-200 dark:border-gray-600"
                  onLoadedData={() => setVideoReady(true)}
                />
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  disabled={!videoReady || uploading}
                  className="mt-2 px-3 py-1.5 text-xs rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 min-h-[40px]"
                >
                  {uploading ? t("publish.uploading") : t("publish.captureFrame")}
                </button>
              </div>
            )}
            {contentImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {contentImages.map((url) => (
                  <button
                    type="button"
                    key={url}
                    onClick={() => setForm({ ...form, coverImage: url })}
                    className={`relative rounded-md overflow-hidden border-2 transition-colors min-h-[44px] ${
                      form.coverImage === url
                        ? "border-primary"
                        : "border-transparent hover:border-gray-300"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={t("publish.coverCandidate")}
                      className="w-28 h-20 object-cover"
                    />
                    {form.coverImage === url && (
                      <span className="absolute top-1 right-1 bg-primary text-white text-[10px] px-1 rounded">
                        {t("publish.coverSelected")}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 text-xs rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 min-h-[40px]"
              >
                {uploading ? t("publish.uploading") : t("publish.uploadCover")}
              </button>
              {form.coverImage && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, coverImage: "" })}
                  className="px-3 py-1.5 text-xs rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 min-h-[40px]"
                >
                  {t("publish.removeCover")}
                </button>
              )}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverUpload}
              />
            </div>
            {form.coverImage && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={form.coverImage}
                alt={t("publish.previewAlt")}
                className="w-full sm:w-48 aspect-video object-cover rounded-md border border-gray-200 dark:border-gray-600 mb-2"
              />
            )}
            <input
              type="text"
              value={form.coverImage || ""}
              onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.statusField")}</label>
            <select
              value={form.status || "published"}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base bg-white"
            >
              <option value="published">{t("adminWorks.published")}</option>
              <option value="draft">{t("adminWorks.draft")}</option>
              <option value="unpublished">{t("adminWorks.unpublished")}</option>
            </select>
          </div>

          {/* 视频平台链接（仅 video 类型） */}
          {work.type === "video" && (
            <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700">
              <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">视频平台嵌入</div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">B 站链接</label>
                <input
                  type="text"
                  placeholder="https://www.bilibili.com/video/BVxxxxxxxxx"
                  value={form.bilibiliUrl || ""}
                  onChange={(e) => setForm({ ...form, bilibiliUrl: e.target.value })}
                  className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[40px] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">YouTube 链接</label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/watch?v=xxxxxxxxx"
                  value={form.youtubeUrl || ""}
                  onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                  className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[40px] text-sm"
                />
              </div>
              {previewing && (
                <div className="text-xs text-blue-600 flex items-center gap-1">
                  <span className="inline-block w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  正在拉取封面 / 标题 / 时长...
                </div>
              )}
            </div>
          )}

          {work.type === "article" && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Slug</label>
                <input
                  type="text"
                  value={form.slug || ""}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  正文内容 <span className="text-gray-400 text-xs font-normal">（Markdown，左侧编辑 / 右侧实时预览）</span>
                </label>
                <MarkdownEditor
                  value={form.content || ""}
                  onChange={(v) => setForm({ ...form, content: v })}
                  minHeight={460}
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium mb-1">{t("adminWorks.categoryLabel")}</label>
              <input
                type="text"
                value={form.category || ""}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t("adminWorks.subCategoryLabel")}</label>
              <input
                type="text"
                value={form.subCategory || ""}
                onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-5 sm:mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2.5 border rounded hover:bg-gray-100 dark:hover:bg-gray-700 min-h-[44px] flex-1 sm:flex-none"
          >
            {t("adminWorks.cancel")}
          </button>
          <button
            onClick={() => onSave(form)}
            className="px-4 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 min-h-[44px] flex-1 sm:flex-none"
          >
            {t("adminWorks.save")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==== 新建作品弹窗 ====
function CreateModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (work: Record<string, unknown>) => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<Record<string, unknown>>({
    type: "video",
    status: "published",
  });
  const [previewing, setPreviewing] = useState(false);

  const isVideo = form.type === "video";

  // 链接变化 → 自动拉元信息
  useEffect(() => {
    if (!isVideo) return;
    const timer = setTimeout(async () => {
      const bili = (form.bilibiliUrl as string)?.trim() || "";
      const yt = (form.youtubeUrl as string)?.trim() || "";
      if (!bili && !yt) return;
      setPreviewing(true);
      try {
        const params = new URLSearchParams();
        if (bili) params.set("bilibiliUrl", bili);
        if (yt) params.set("youtubeUrl", yt);
        const res = await fetch(`/api/works/preview?${params}`);
        if (!res.ok) return;
        const json = await res.json();
        const meta = json.bilibili || json.youtube;
        if (!meta) return;
        setForm((prev) => {
          const next: Record<string, unknown> = { ...prev };
          if (!next.title && meta.title) next.title = meta.title;
          if (!next.coverImage && meta.coverImage) next.coverImage = meta.coverImage;
          if (!next.duration && meta.duration) next.duration = meta.duration;
          if (meta.aid != null) next.bilibiliAid = meta.aid;
          if (meta.cid != null) next.bilibiliCid = meta.cid;
          return next;
        });
      } finally {
        setPreviewing(false);
      }
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.bilibiliUrl, form.youtubeUrl, isVideo]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-white dark:bg-gray-800 sm:rounded-lg rounded-t-xl p-5 sm:p-6 w-full max-h-[94vh] overflow-y-auto sm:max-w-3xl">
        <h3 className="text-lg font-bold mb-4">新建作品</h3>

        <div className="space-y-3">
          {/* 类型切换 */}
          <div>
            <label className="block text-sm font-medium mb-1">类型</label>
            <div className="flex gap-2">
              {(["video", "article"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm({ ...form, type })}
                  className={`px-4 py-2 rounded-lg text-sm min-h-[40px] ${
                    form.type === type
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {type === "video" ? "🎬 视频" : "📝 文章"}
                </button>
              ))}
            </div>
          </div>

          {/* 标题 */}
          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.titleLabel")} *</label>
            <input
              type="text"
              required
              value={(form.title as string) || ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm sm:text-base"
              placeholder={isVideo ? "视频标题" : "文章标题"}
            />
          </div>

          {/* 简介 */}
          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.descLabel")}</label>
            <textarea
              value={(form.description as string) || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 text-sm sm:text-base"
              rows={2}
              placeholder="简短描述（选填）"
            />
          </div>

          {/* 视频类型专属：平台链接 */}
          {isVideo && (
            <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700">
              <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">视频平台嵌入（至少填一个）</div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">B 站链接</label>
                <input
                  type="text"
                  placeholder="https://www.bilibili.com/video/BVxxxxxxxxx"
                  value={(form.bilibiliUrl as string) || ""}
                  onChange={(e) => setForm({ ...form, bilibiliUrl: e.target.value })}
                  className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[40px] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">YouTube 链接</label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/watch?v=xxxxxxxxx"
                  value={(form.youtubeUrl as string) || ""}
                  onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                  className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[40px] text-sm"
                />
              </div>
              {previewing && (
                <div className="text-xs text-blue-600 flex items-center gap-1">
                  <span className="inline-block w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  正在拉取封面 / 标题 / 时长...
                </div>
              )}
            </div>
          )}

          {/* 文章类型专属：slug + 正文 */}
          {!isVideo && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Slug（URL 路径）</label>
                <input
                  type="text"
                  placeholder="my-article"
                  value={(form.slug as string) || ""}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[40px] text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  正文内容 <span className="text-gray-400 text-xs font-normal">（Markdown，左侧编辑 / 右侧实时预览）</span>
                </label>
                <MarkdownEditor
                  value={(form.content as string) || ""}
                  onChange={(v) => setForm({ ...form, content: v })}
                  minHeight={460}
                />
              </div>
            </>
          )}

          {/* 分类 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium mb-1">{t("adminWorks.categoryLabel")}</label>
              <input
                type="text"
                value={(form.category as string) || ""}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm"
                placeholder="如：设计 / 开发"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t("adminWorks.subCategoryLabel")}</label>
              <input
                type="text"
                value={(form.subCategory as string) || ""}
                onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm"
                placeholder="选填"
              />
            </div>
          </div>

          {/* 状态 */}
          <div>
            <label className="block text-sm font-medium mb-1">{t("adminWorks.statusField")}</label>
            <select
              value={(form.status as string) || "published"}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full border dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-900 dark:text-gray-200 min-h-[44px] text-sm bg-white"
            >
              <option value="published">立即发布</option>
              <option value="draft">保存草稿</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-5 sm:mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2.5 border rounded hover:bg-gray-100 dark:hover:bg-gray-700 min-h-[44px] flex-1 sm:flex-none"
          >
            取消
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.title || String(form.title).trim() === ""}
            className="px-4 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 min-h-[44px] flex-1 sm:flex-none"
          >
            创建
          </button>
        </div>
      </div>
    </div>
  );
}
