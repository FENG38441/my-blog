"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface MeFull {
  provider: string;
  login: string;
  displayName: string;
  bio: string;
  gender: string;
  region: string;
  createdAt: string;
  avatar: string;
  email: string;
  creator: boolean;
}

const inputCls =
  "w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm sm:text-base bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]";

export default function ProfilePage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [data, setData] = useState<MeFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    displayName: "",
    bio: "",
    gender: "",
    region: "",
    avatar: "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/me/full")
      .then((r) => {
        if (r.status === 401) {
          window.location.assign("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) {
          if (d.error) setLoadError(d.error);
          else {
            setData(d);
            setForm({
              displayName: d.displayName || "",
              bio: d.bio || "",
              gender: d.gender || "",
              region: d.region || "",
              avatar: d.avatar || "",
            });
          }
        }
      })
      .catch(() => setLoadError(t("profile.loadFail")))
      .finally(() => setLoading(false));
  }, [t]);

  const set = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSaveError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/me/avatar", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(d.error || t("profile.saveFail"));
        return;
      }
      set("avatar", d.url);
    } catch {
      setSaveError(t("profile.saveFail"));
    } finally {
      setUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const res = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(d.error || t("profile.saveFail"));
        return;
      }
      setSaved(true);
      // 保存后立即用本地 state 更新头像/昵称/简介展示
      setData((prev) =>
        prev
          ? {
              ...prev,
              displayName: form.displayName,
              bio: form.bio,
              gender: form.gender,
              region: form.region,
              avatar: form.avatar,
            }
          : prev
      );
      router.refresh();
    } catch {
      setSaveError(t("profile.saveFail"));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    window.location.assign("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-500">{t("profile.loading")}</div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="text-gray-500">{loadError || t("profile.notLoggedIn")}</div>
        <Link href="/login" className="text-primary hover:underline text-sm">
          {t("profile.goLogin")}
        </Link>
      </div>
    );
  }

  const providerLabel =
    data.provider === "email"
      ? t("profile.providerEmail")
      : t("profile.providerGitee");

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6 py-2 sm:py-0">
      {/* 头部 */}
      <div className="flex items-center gap-3 sm:gap-4">
        {data.avatar ? (
          <Image
            src={data.avatar}
            alt=""
            width={64}
            height={64}
            unoptimized
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-gray-200 dark:border-gray-700 object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary flex items-center justify-center text-xl font-bold text-white">
            {(data.displayName || data.login).slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 truncate">
            {data.displayName || data.login}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            @{data.login} · {providerLabel}
          </p>
        </div>
      </div>

      {/* 编辑资料表单 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 sm:mb-4">
          {t("profile.editTitle")}
        </h2>

        <div className="space-y-4">
          {/* 头像 */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
              {t("profile.avatarLabel")}
            </label>
            <div className="flex items-center gap-3">
              {form.avatar ? (
                <Image
                  src={form.avatar}
                  alt=""
                  width={64}
                  height={64}
                  unoptimized
                  className="w-16 h-16 rounded-full border border-gray-200 dark:border-gray-600 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xl font-bold text-white">
                  {(form.displayName || data.login).slice(0, 1).toUpperCase()}
                </span>
              )}
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploading}
                className="shrink-0 px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 min-h-[44px]"
              >
                {uploading ? t("profile.uploading") : t("profile.uploadAvatar")}
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadAvatar}
              />
            </div>
            <input
              value={form.avatar}
              onChange={(e) => set("avatar", e.target.value)}
              placeholder={t("profile.avatarUrlPh")}
              className={`${inputCls} mt-2`}
            />
          </div>

          {/* 昵称 */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
              {t("profile.displayName")}
            </label>
            <input
              value={form.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              className={inputCls}
            />
          </div>

          {/* 简介 */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
              {t("profile.bio")}
            </label>
            <textarea
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
              rows={3}
              className={inputCls}
            />
          </div>

          {/* 性别 + 地区 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
                {t("profile.gender")}
              </label>
              <select
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
                className={inputCls}
              >
                <option value="">{t("profile.genderUnspecified")}</option>
                <option value="male">{t("profile.genderMale")}</option>
                <option value="female">{t("profile.genderFemale")}</option>
                <option value="other">{t("profile.genderOther")}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
                {t("profile.region")}
              </label>
              <input
                value={form.region}
                onChange={(e) => set("region", e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* 只读信息 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm border-t border-gray-100 dark:border-gray-700 pt-3">
            {data.email && (
              <InfoRow label={t("profile.email")} value={data.email} />
            )}
            {data.createdAt && (
              <InfoRow
                label={t("profile.joinedAt")}
                value={fmtDate(data.createdAt, locale)}
              />
            )}
          </div>

          {saveError && <p className="text-sm text-red-600">{saveError}</p>}
          {saved && (
            <p className="text-sm text-green-600">{t("profile.saveSuccess")}</p>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50 min-h-[48px]"
          >
            {saving ? t("profile.saving") : t("profile.save")}
          </button>
        </div>
      </div>

      {/* 我的主页入口 */}
      <Link
        href={`/u/${encodeURIComponent(data.login)}`}
        className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-primary transition-colors"
      >
        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
          {t("profile.myHome")}
        </span>
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {/* 私信入口 */}
      <Link
        href="/messages"
        className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-primary transition-colors"
      >
        <span className="flex items-center gap-3">
          <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
            {t("profile.goMessages")}
          </span>
        </span>
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {/* 退出登录 */}
      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-gray-700 hover:border-red-200 active:bg-red-100 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        {t("nav.logout")}
      </button>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 dark:text-gray-400 shrink-0">{label}</span>
      <span className="text-gray-800 dark:text-gray-200 break-all">{value}</span>
    </div>
  );
}

function fmtDate(iso: string | undefined, locale: string): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString(
      locale === "en" ? "en-US" : locale === "hk" ? "zh-HK" : "zh-CN"
    );
  } catch {
    return iso.slice(0, 10);
  }
}
