"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface MeFull {
  provider: string;
  login: string;
  displayName: string;
  createdAt: string;
  email: string;
  creator: boolean;
  bio?: string;
  gender?: string;
  region?: string;
  avatar?: string;
}

export default function ProfilePage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<MeFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/me/full", { signal: ctrl.signal })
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
            setData(d); // 第一阶段：秒渲染（纯 session）
            // 第二阶段：后台异步补 D1 users 表增强数据（bio/gender/region）
            fetch("/api/me/extra", { signal: ctrl.signal })
              .then((r) => (r.ok ? r.json() : null))
              .then((extra) => {
                if (extra) {
                  setData((prev) => prev ? {
                    ...prev,
                    bio: extra.bio || prev.bio,
                    gender: extra.gender || prev.gender,
                    region: extra.region || prev.region,
                    createdAt: extra.createdAt || prev.createdAt,
                    avatar: extra.avatar || prev.avatar,
                    displayName: extra.displayName || prev.displayName,
                  } : prev);
                  // 如果有 bio，预填到编辑框
                  if (extra.bio !== undefined) setBioDraft(extra.bio);
                }
              })
              .catch(() => {}); // extra 失败静默，不影响主流程
          }
        }
      })
      .catch((e) => {
        if (e?.name !== "AbortError") setLoadError(t("profile.loadFail"));
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [t]);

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
      <div className="min-w-0">
        <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 truncate">
          {data.displayName || data.login}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          @{data.login} · {providerLabel}
        </p>
      </div>

      {/* 基本信息 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 sm:mb-4">
          {t("profile.basicInfo")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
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
      </div>

      {/* 个人简介（可编辑） */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
            个人简介
          </h2>
          {!editing && (
            <button
              onClick={() => { setBioDraft(data.bio || ""); setEditing(true); setSaveMsg(""); }}
              className="text-xs text-primary hover:underline"
            >
              编辑
            </button>
          )}
        </div>

        {!editing ? (
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
            {data.bio && data.bio.trim() ? data.bio : <span className="text-gray-400 dark:text-gray-500">暂无简介，点击右侧「编辑」添加</span>}
          </p>
        ) : (
          <div className="space-y-3">
            <textarea
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value.slice(0, 200))}
              rows={4}
              placeholder="介绍一下自己吧... (最多 200 字)"
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-800 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">{bioDraft.length}/200</span>
              <div className="flex items-center gap-2">
                {saveMsg && <span className="text-xs text-green-600">{saveMsg}</span>}
                <button
                  onClick={() => { setEditing(false); setSaveMsg(""); }}
                  className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={async () => {
                    setSaving(true);
                    setSaveMsg("");
                    try {
                      const r = await fetch("/api/me/profile", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ bio: bioDraft.trim() }),
                      });
                      if (r.ok) {
                        setData({ ...data, bio: bioDraft.trim() });
                        setSaveMsg("已保存");
                        setTimeout(() => setEditing(false), 800);
                      } else {
                        let errText = "";
                        try { errText = await r.text(); } catch { /* 忽略 */ }
                        let errMsg = "保存失败";
                        try {
                          const j = JSON.parse(errText);
                          if (j && j.error) errMsg = j.error;
                        } catch { /* 忽略 */ }
                        setSaveMsg(`${errMsg} (${r.status})`);
                        console.warn("[bio update]", r.status, errText);
                      }
                    } catch {
                      setSaveMsg("网络错误");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  disabled={saving}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded-md hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "保存中..." : "保存"}
                </button>
              </div>
            </div>
          </div>
        )}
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
