"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import MarkdownPreview from "@/components/MarkdownPreview";
import { useI18n } from "@/components/LanguageProvider";

type Type = "video" | "article";

const today = new Date().toISOString().slice(0, 10);

const inputCls =
  "w-full border border-gray-300 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]";

export default function PublishForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [type, setType] = useState<Type>("video");
  const [form, setForm] = useState({
    title: "",
    description: "",
    videoUrl: "",
    coverImage: "",
    duration: "",
    content: "",
    date: today,
    bilibiliUrl: "",
    youtubeUrl: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const [imageUploading, setImageUploading] = useState(false);

  const set = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  // 视频平台链接变化 → 自动拉元信息（标题/封面/时长），debounce 800ms
  useEffect(() => {
    if (type !== "video") return;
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
          return next;
        });
      } finally {
        setPreviewing(false);
      }
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.bilibiliUrl, form.youtubeUrl, type]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, ...form }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t("publish.fail"));
        setLoading(false);
        return;
      }
      router.push("/works");
      router.refresh();
    } catch {
      setError(t("publish.networkError"));
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t("publish.uploadFail"));
        return;
      }
      set("videoUrl", data.url);

      // 自动截取视频首帧作为封面
      try {
        const blob = await captureFrame(file);
        if (blob) {
          const cfd = new FormData();
          cfd.append("file", new File([blob], "cover.jpg", { type: "image/jpeg" }));
          const cres = await fetch("/api/upload", { method: "POST", body: cfd });
          const cdata = await cres.json().catch(() => ({}));
          if (cres.ok) set("coverImage", cdata.url);
        }
      } catch {
        // 截帧失败不阻断发布，封面留空由后端用占位图
      }
    } catch {
      setError(t("publish.uploadFailNet"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // 从预览视频当前播放位置截取一帧作为封面
  const captureCurrentFrame = async () => {
    const video = previewVideoRef.current;
    if (!video) return;
    setError("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((r) =>
        canvas.toBlob(r, "image/jpeg", 0.85)
      );
      if (!blob) return;
      const fd = new FormData();
      fd.append("file", new File([blob], "cover.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || t("publish.coverUploadFail"));
      else set("coverImage", data.url);
    } catch {
      setError(t("publish.coverUploadFailNet"));
    }
  };

  // 在正文光标处插入 Markdown 图片语法
  const insertImageMarkdown = (imageUrl: string) => {
    const textarea = contentRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const before = form.content.slice(0, start);
    const after = form.content.slice(end);
    const insert = `![图片](${imageUrl})`;
    const newValue = `${before}${insert}${after}`;
    set("content", newValue);
    // 光标放到插入内容之后
    requestAnimationFrame(() => {
      const pos = start + insert.length;
      textarea.focus();
      textarea.setSelectionRange(pos, pos);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t("publish.imageUploadFail"));
        return;
      }
      insertImageMarkdown(data.url);
    } catch {
      setError(t("publish.imageUploadFailNet"));
    } finally {
      setImageUploading(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  // 上传独立封面图（文章用）
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t("publish.coverUploadFail"));
        return;
      }
      set("coverImage", data.url);
    } catch {
      setError(t("publish.coverUploadFailNet"));
    } finally {
      setUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  // 从正文 Markdown 中提取所有图片地址（用于选择封面）
  const contentImages = Array.from(
    form.content.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)
  ).map((m) => m[1]);

  // 用 canvas 从本地视频文件截取首帧，返回 JPEG Blob
  const captureFrame = (file: File): Promise<Blob | null> =>
    new Promise((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;
      const objUrl = URL.createObjectURL(file);
      video.src = objUrl;
      const cleanup = () => URL.revokeObjectURL(objUrl);
      video.addEventListener("loadeddata", () => {
        video.currentTime = Math.min(0.1, video.duration || 0.1);
      });
      video.addEventListener("seeked", () => {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          cleanup();
          resolve(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            cleanup();
            resolve(blob);
          },
          "image/jpeg",
          0.85
        );
      });
      video.addEventListener("error", () => {
        cleanup();
        resolve(null);
      });
    });

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
      <div className="flex gap-2 sm:gap-3">
        {(["video", "article"] as Type[]).map((ty) => (
          <button
            type="button"
            key={ty}
            onClick={() => setType(ty)}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors min-h-[44px] ${
              type === ty
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {ty === "video" ? t("publish.typeVideo") : t("publish.typeArticle")}
          </button>
        ))}
      </div>

      <Field label={t("publish.titleLabel")} value={form.title} onChange={(v) => set("title", v)} />

      {type === "video" ? (
        <>
          <Field
            label={t("publish.descLabel")}
            value={form.description}
            onChange={(v) => set("description", v)}
            textarea
          />
          <div>
            <label className="block text-sm text-gray-600 mb-1">{t("publish.videoUrlLabel")}</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={form.videoUrl}
                onChange={(e) => set("videoUrl", e.target.value)}
                placeholder={t("publish.videoUrlPh")}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="shrink-0 px-3 py-2 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200 disabled:opacity-50 min-h-[44px]"
              >
                {uploading ? t("publish.uploading") : t("publish.upload")}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={handleUpload}
              />
            </div>
            {uploading && (
              <p className="text-xs text-gray-500 mt-1">{t("publish.videoUploading")}</p>
            )}
            {form.videoUrl && !uploading && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-1">{t("publish.preview")}</p>
                <video
                  ref={previewVideoRef}
                  src={form.videoUrl}
                  controls
                  onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (d && isFinite(d) && !form.duration) {
                      const m = Math.floor(d / 60);
                      const s = Math.floor(d % 60);
                      set("duration", `${m}:${String(s).padStart(2, "0")}`);
                    }
                  }}
                  className="w-full rounded-md bg-black max-h-72"
                />
                <button
                  type="button"
                  onClick={captureCurrentFrame}
                  className="mt-2 text-xs px-3 py-1.5 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 min-h-[40px]"
                >
                  {t("publish.captureFrame")}
                </button>
              </div>
            )}
            {form.coverImage && !uploading && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-1">
                  {t("publish.coverNote")}
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.coverImage}
                  alt={t("publish.previewAlt")}
                  className="w-full sm:w-48 aspect-video object-cover rounded-md border border-gray-200"
                />
              </div>
            )}
          </div>
          {/* 视频平台嵌入 */}
          <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              视频平台嵌入（至少填一个）
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">B 站链接</label>
              <input
                type="text"
                placeholder="https://www.bilibili.com/video/BVxxxxxxxxx"
                value={form.bilibiliUrl}
                onChange={(e) => set("bilibiliUrl", e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">YouTube 链接</label>
              <input
                type="text"
                placeholder="https://www.youtube.com/watch?v=xxxxxxxxx"
                value={form.youtubeUrl}
                onChange={(e) => set("youtubeUrl", e.target.value)}
                className={inputCls}
              />
            </div>
            {previewing && (
              <div className="text-xs text-blue-600 flex items-center gap-1">
                <span className="inline-block w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                正在拉取封面 / 标题 / 时长...
              </div>
            )}
          </div>

          <Field
            label={t("publish.durationLabel")}
            value={form.duration}
            onChange={(v) => set("duration", v)}
            placeholder={t("publish.durationPh")}
          />
        </>
      ) : (
        <>
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              {t("publish.contentLabel")}
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-gray-300 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-primary flex flex-col">
                <textarea
                  ref={contentRef}
                  value={form.content}
                  onChange={(e) => set("content", e.target.value)}
                  placeholder={t("publish.contentPh")}
                  rows={10}
                  className="w-full flex-1 min-h-[16rem] px-3 py-2 text-sm sm:text-base focus:outline-none resize-y"
                />
                <div className="flex items-center gap-1 px-2 py-1.5 bg-gray-50 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={imageUploading}
                    className="px-2 py-1 text-xs text-gray-700 hover:bg-gray-200 rounded disabled:opacity-50 min-h-[36px]"
                  >
                    {imageUploading ? t("publish.uploading") : t("publish.insertImage")}
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </div>
              </div>
              <div className="border border-gray-200 rounded-md bg-white min-h-[16rem] max-h-[40rem] overflow-auto">
                <div className="px-2 py-1.5 bg-gray-50 border-b border-gray-200 text-xs text-gray-500">
                  {t("publish.livePreview")}
                </div>
                <MarkdownPreview source={form.content} />
              </div>
            </div>
          </div>

          {/* 文章封面：从正文已插入的图片中点击选择 */}
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              {t("publish.coverLabel")}
            </label>
            {contentImages.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {contentImages.map((url) => (
                  <button
                    type="button"
                    key={url}
                    onClick={() => set("coverImage", url)}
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
            ) : (
              <p className="text-xs text-gray-500">
                {t("publish.coverEmpty")}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 text-xs rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 min-h-[40px]"
              >
                {uploading ? t("publish.uploading") : t("publish.uploadCover")}
              </button>
              {form.coverImage && (
                <button
                  type="button"
                  onClick={() => set("coverImage", "")}
                  className="px-3 py-1.5 text-xs rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 min-h-[40px]"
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
              <div className="mt-2">
                <p className="text-xs text-gray-500 mb-1">{t("publish.currentCover")}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.coverImage}
                  alt={t("publish.previewAlt")}
                  className="w-full sm:w-48 aspect-video object-cover rounded-md border border-gray-200"
                />
              </div>
            )}
          </div>
        </>
      )}

      <Field label={t("publish.dateLabel")} value={form.date} onChange={(v) => set("date", v)} />

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-primary text-white py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50 min-h-[48px]"
      >
        {loading ? t("publish.submitting") : t("publish.submit")}
      </button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  textarea?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm text-gray-600 mb-1">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={4}
          className={inputCls}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputCls}
        />
      )}
    </div>
  );
}
