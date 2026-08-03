"use client";

import Image from "next/image";
import { useState, useRef } from "react";
import type { WorkItem } from "@/lib/data";
import { useI18n } from "@/components/LanguageProvider";

interface Props {
  works: WorkItem[];
}

export default function ManageClient({ works }: Props) {
  const { t } = useI18n();
  const [list, setList] = useState<WorkItem[]>(works);
  const [coverId, setCoverId] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const uploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({})) as { error?: string; url?: string };
      if (!res.ok) {
        setMsg(data.error || t("manage.coverUploadFail"));
      } else {
        setCoverUrl(data.url || "");
      }
    } catch {
      setMsg(t("manage.coverUploadFailNet"));
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const openCover = (id: string, current: string) => {
    setCoverId(id);
    setCoverUrl(current);
    setMsg("");
  };

  const saveCover = async () => {
    if (!coverId) return;
    const res = await fetch(`/api/works/${coverId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coverImage: coverUrl }),
    });
    if (res.ok) {
      setList((l) =>
        l.map((w) =>
          w.id === coverId ? ({ ...w, coverImage: coverUrl } as WorkItem) : w
        )
      );
      setMsg(t("manage.coverUpdated"));
      setCoverId(null);
    } else {
      setMsg(t("manage.updateFail"));
    }
  };

  const remove = async (id: string) => {
    if (!confirm(t("manage.confirmDelete"))) return;
    const res = await fetch(`/api/admin/works/${id}`, { method: "DELETE" });
    if (res.ok) {
      setList((l) => l.filter((w) => w.id !== id));
    } else {
      alert(t("manage.deleteFail"));
    }
  };

  if (list.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 sm:p-10 text-center text-gray-500">
        {t("manage.empty")}
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {list.map((w) => (
        <div
          key={w.id}
          className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 bg-white rounded-lg shadow p-3 sm:p-4"
        >
          <div className="relative w-full sm:w-40 aspect-video rounded overflow-hidden bg-gray-100 shrink-0">
            <Image
              src={w.coverImage}
              alt={w.title}
              fill
              className="object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`text-xs px-2 py-0.5 rounded shrink-0 ${
                  w.type === "video"
                    ? "bg-red-100 text-red-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {w.type === "video" ? t("manage.typeVideo") : t("manage.typeArticle")}
              </span>
              <h3 className="font-semibold text-gray-900 truncate">{w.title}</h3>
            </div>
            <p className="text-xs text-gray-400 break-all">{w.id}</p>
          </div>
          <div className="flex gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => openCover(w.id, w.coverImage)}
              className="flex-1 sm:flex-none px-3 py-2 text-sm rounded-md bg-primary text-white hover:opacity-90 min-h-[44px]"
            >
              {t("manage.setCover")}
            </button>
            <button
              onClick={() => remove(w.id)}
              className="flex-1 sm:flex-none px-3 py-2 text-sm rounded-md bg-red-50 text-red-600 hover:bg-red-100 min-h-[44px]"
            >
              {t("manage.delete")}
            </button>
          </div>
        </div>
      ))}

      {coverId && (
        <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white sm:rounded-lg shadow-lg p-5 sm:p-6 w-full sm:w-[440px] sm:rounded-none rounded-t-xl max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-4">{t("manage.coverTitle")}</h3>
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <input
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder={t("manage.coverPh")}
                className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="shrink-0 px-3 py-2 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200 disabled:opacity-50 min-h-[44px]"
              >
                {uploadingCover ? t("manage.coverUploading") : t("publish.upload")}
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={uploadCover}
              />
            </div>
            {coverUrl && (
              <div className="relative w-full aspect-video rounded overflow-hidden bg-gray-100 mb-3">
                <Image
                  src={coverUrl}
                  alt={t("publish.previewAlt")}
                  fill
                  className="object-cover"
                />
              </div>
            )}
            {msg && <p className="text-sm text-green-600 mt-2">{msg}</p>}
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setCoverId(null)}
                className="flex-1 sm:flex-none px-4 py-2 text-sm rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 min-h-[44px]"
              >
                {t("manage.cancel")}
              </button>
              <button
                onClick={saveCover}
                className="flex-1 sm:flex-none px-4 py-2 text-sm rounded-md bg-primary text-white hover:opacity-90 min-h-[44px]"
              >
                {t("manage.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
