"use client";

export const runtime = "edge";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

interface AdminWork {
  id: string;
  type: "video" | "article";
  title: string;
  slug?: string;
  description?: string;
  coverImage?: string;
  videoUrl?: string;
  duration?: string;
  content?: string;
  category?: string;
  subCategory?: string;
  tags?: string[];
  date: string;
  status: string;
  owner?: string;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  published: { label: "已发布", color: "bg-green-100 text-green-800" },
  draft: { label: "草稿", color: "bg-yellow-100 text-yellow-800" },
  unpublished: { label: "已下架", color: "bg-gray-100 text-gray-600" },
};

export default function AdminWorksPage() {
  const router = useRouter();
  const [works, setWorks] = useState<AdminWork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [editingWork, setEditingWork] = useState<AdminWork | null>(null);
  const [deletingWork, setDeletingWork] = useState<AdminWork | null>(null);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterStatus !== "all") params.set("status", filterStatus);
      if (filterType !== "all") params.set("type", filterType);
      const res = await fetch(`/api/admin/works?${params}`);
      if (res.status === 403) {
        setError("无权限访问，仅创作者本人可管理作品");
        return;
      }
      if (!res.ok) throw new Error("获取失败");
      const data = await res.json();
      setWorks(data.works || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterType]);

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
      if (!res.ok) throw new Error("操作失败");
      setWorks((prev) =>
        prev.map((w) => (w.id === work.id ? { ...w, status: newStatus } : w))
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "操作失败");
    }
  };

  const handleDelete = async () => {
    if (!deletingWork) return;
    try {
      const res = await fetch(`/api/admin/works/${deletingWork.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("删除失败");
      setWorks((prev) => prev.filter((w) => w.id !== deletingWork.id));
      setDeletingWork(null);
    } catch (e) {
      alert(e instanceof Error ? e.message : "删除失败");
    }
  };

  if (error === "无权限访问，仅创作者本人可管理作品") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center max-w-md p-5 sm:p-8 bg-white rounded-lg shadow">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-xl sm:text-2xl font-bold mb-2">访问受限</h1>
          <p className="text-gray-600 mb-4 text-sm sm:text-base">
            您没有权限访问作品管理页面。
          </p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 min-h-[44px]"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8 px-3 sm:px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-5 sm:mb-6 gap-3">
          <h1 className="text-xl sm:text-2xl font-bold">作品管理</h1>
          <div className="flex gap-2">
            <button
              onClick={fetchWorks}
              className="px-3 py-2 text-sm border rounded hover:bg-white min-h-[40px]"
            >
              刷新
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-5 sm:mb-6">
          <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 py-1 no-scrollbar">
            <span className="text-sm text-gray-600 shrink-0">状态:</span>
            {[
              { v: "all", l: "全部" },
              { v: "published", l: "已发布" },
              { v: "draft", l: "草稿" },
              { v: "unpublished", l: "已下架" },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => setFilterStatus(o.v)}
                className={`shrink-0 px-3 py-1.5 text-sm rounded-full min-h-[36px] ${
                  filterStatus === o.v
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-700 border"
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 py-1 no-scrollbar">
            <span className="text-sm text-gray-600 shrink-0">类型:</span>
            {[
              { v: "all", l: "全部" },
              { v: "video", l: "视频" },
              { v: "article", l: "文章" },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => setFilterType(o.v)}
                className={`shrink-0 px-3 py-1.5 text-sm rounded-full min-h-[36px] ${
                  filterType === o.v
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-700 border"
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>

        {loading && <div className="text-center py-12 text-gray-500">加载中...</div>}
        {error && !loading && (
          <div className="text-center py-12 text-red-500">{error}</div>
        )}

        {!loading && works.length === 0 && (
          <div className="text-center py-12 text-gray-500">暂无作品</div>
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
      </div>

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
              if (!res.ok) throw new Error("保存失败");
              setWorks((prev) =>
                prev.map((w) => (w.id === updated.id ? { ...w, ...updated } : w))
              );
              setEditingWork(null);
            } catch (e) {
              alert(e instanceof Error ? e.message : "保存失败");
            }
          }}
        />
      )}

      {/* Delete Confirm */}
      {deletingWork && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white sm:rounded-lg rounded-t-xl p-5 sm:p-6 w-full sm:max-w-sm">
            <h3 className="text-lg font-bold mb-2">确认删除</h3>
            <p className="text-gray-600 mb-4 text-sm sm:text-base">
              确定要删除作品「{deletingWork.title}」吗？此操作不可恢复。
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDeletingWork(null)}
                className="px-4 py-2.5 border rounded hover:bg-gray-100 min-h-[44px] flex-1 sm:flex-none"
              >
                取消
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2.5 bg-red-600 text-white rounded hover:bg-red-700 min-h-[44px] flex-1 sm:flex-none"
              >
                确认删除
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
  const statusInfo = STATUS_LABELS[work.status] || { label: work.status, color: "bg-gray-100 text-gray-600" };
  const link = work.type === "video"
    ? `/works/videos/${work.id}`
    : work.slug
    ? `/works/articles/${work.slug}`
    : "#";

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {work.coverImage && (
        <div className="aspect-video bg-gray-100 overflow-hidden">
          <img
            src={work.coverImage}
            alt={work.title}
            className="w-full h-full object-cover"
            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
          />
        </div>
      )}
      <div className="p-3 sm:p-4">
        <div className="flex items-start justify-between mb-2 gap-2">
          <div className="min-w-0">
            <span className="text-xs text-gray-500 uppercase">{work.type}</span>
            <h3 className="font-semibold line-clamp-2">{work.title}</h3>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded shrink-0 ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>

        {work.description && (
          <p className="text-sm text-gray-500 line-clamp-2 mb-2">{work.description}</p>
        )}

        <div className="text-xs text-gray-400 mb-3">
          {work.date}
          {work.category && ` · ${work.category}`}
          {work.subCategory && ` / ${work.subCategory}`}
        </div>

        <div className="flex gap-1.5 sm:gap-2 flex-wrap">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-2 py-1.5 border rounded hover:bg-gray-50 min-h-[34px]"
          >
            查看
          </a>
          <button
            onClick={onEdit}
            className="text-xs px-2 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 min-h-[34px]"
          >
            编辑
          </button>
          {work.status === "published" ? (
            <button
              onClick={() => onStatusChange("unpublished")}
              className="text-xs px-2 py-1.5 bg-yellow-500 text-white rounded hover:bg-yellow-600 min-h-[34px]"
            >
              下架
            </button>
          ) : work.status === "unpublished" ? (
            <button
              onClick={() => onStatusChange("published")}
              className="text-xs px-2 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 min-h-[34px]"
            >
              重新发布
            </button>
          ) : (
            <button
              onClick={() => onStatusChange("published")}
              className="text-xs px-2 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 min-h-[34px]"
            >
              发布
            </button>
          )}
          <button
            onClick={onDelete}
            className="text-xs px-2 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 min-h-[34px]"
          >
            删除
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
  const [form, setForm] = useState<Partial<AdminWork>>({ ...work });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-white sm:rounded-lg rounded-t-xl p-5 sm:p-6 w-full sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <h3 className="text-lg font-bold mb-4">编辑作品</h3>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">标题</label>
            <input
              type="text"
              value={form.title || ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border rounded px-3 py-2 min-h-[44px] text-sm sm:text-base"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">描述</label>
            <textarea
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border rounded px-3 py-2 text-sm sm:text-base"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">封面图 URL</label>
            <input
              type="text"
              value={form.coverImage || ""}
              onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
              className="w-full border rounded px-3 py-2 min-h-[44px] text-sm sm:text-base"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">状态</label>
            <select
              value={form.status || "published"}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full border rounded px-3 py-2 min-h-[44px] text-sm sm:text-base bg-white"
            >
              <option value="published">已发布</option>
              <option value="draft">草稿</option>
              <option value="unpublished">已下架</option>
            </select>
          </div>

          {work.type === "article" && (
            <div>
              <label className="block text-sm font-medium mb-1">Slug</label>
              <input
                type="text"
                value={form.slug || ""}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="w-full border rounded px-3 py-2 min-h-[44px] text-sm sm:text-base"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium mb-1">分类</label>
              <input
                type="text"
                value={form.category || ""}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border rounded px-3 py-2 min-h-[44px] text-sm sm:text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">子分类</label>
              <input
                type="text"
                value={form.subCategory || ""}
                onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                className="w-full border rounded px-3 py-2 min-h-[44px] text-sm sm:text-base"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-5 sm:mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2.5 border rounded hover:bg-gray-100 min-h-[44px] flex-1 sm:flex-none"
          >
            取消
          </button>
          <button
            onClick={() => onSave(form)}
            className="px-4 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 min-h-[44px] flex-1 sm:flex-none"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
