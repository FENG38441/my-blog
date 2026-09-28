"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface MeFull {
  provider: string;
  login: string;
  displayName: string;
  bio: string;
  createdAt: string;
  avatar: string;
  email: string;
  creator: boolean;
}

export default function ProfilePage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<MeFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 资料编辑（仅密码账号）
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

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
          if (d.error) setError(d.error);
          else setData(d);
        }
      })
      .catch(() => setError(t("profile.loadFail")))
      .finally(() => setLoading(false));
  }, [t]);

  const startEdit = () => {
    if (!data) return;
    setEditName(data.displayName || "");
    setEditBio(data.bio || "");
    setSaveMsg("");
    setEditing(true);
  };

  const saveProfile = async () => {
    if (saving) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: editName.trim(), bio: editBio.trim() }),
      });
      const d = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        user?: { displayName: string; bio: string };
      };
      if (res.ok && d.ok && d.user) {
        setData((prev) =>
          prev ? { ...prev, displayName: d.user!.displayName, bio: d.user!.bio } : prev
        );
        setEditing(false);
        setSaveMsg(t("profile.saved"));
      } else {
        setSaveMsg(t(`account.${d.error || "SERVER_ERROR"}`));
      }
    } catch {
      setSaveMsg(t("profile.loadFail"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-500">{t("profile.loading")}</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="text-gray-500">{error || t("profile.notLoggedIn")}</div>
        <Link
          href="/login"
          className="text-primary hover:underline text-sm"
        >
          {t("profile.goLogin")}
        </Link>
      </div>
    );
  }

  const providerLabel =
    data.provider === "password"
      ? t("profile.providerPassword")
      : data.provider === "github"
        ? t("profile.providerGithub")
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
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-gray-200"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary flex items-center justify-center text-xl font-bold text-white">
            {(data.displayName || data.login).slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
            {data.displayName || data.login}
          </h1>
          <p className="text-gray-500 text-sm">
            @{data.login} · {providerLabel}
          </p>
        </div>
      </div>

      {/* 基本信息 */}
      <div className="bg-white rounded-lg border p-4 sm:p-6">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <h2 className="text-sm font-semibold text-gray-700">{t("profile.basicInfo")}</h2>
          {data.provider === "password" && !editing && (
            <button
              onClick={startEdit}
              className="text-sm text-primary hover:underline"
            >
              {t("profile.edit")}
            </button>
          )}
        </div>

        {editing ? (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                {t("profile.displayName")}
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                maxLength={40}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                {t("profile.bio")}
              </label>
              <textarea
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                maxLength={200}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={saveProfile}
                disabled={saving || !editName.trim()}
                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {saving ? t("profile.saving") : t("profile.save")}
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
              >
                {t("login.close")}
              </button>
              {saveMsg && <span className="text-xs text-gray-500">{saveMsg}</span>}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-2 text-sm">
            <InfoRow label={t("profile.displayName")} value={data.displayName} />
            {data.email && <InfoRow label={t("profile.email")} value={data.email} />}
            {data.bio && <InfoRow label={t("profile.bio")} value={data.bio} />}
            {data.createdAt && (
              <InfoRow label={t("profile.joinedAt")} value={fmtDate(data.createdAt, locale)} />
            )}
          </div>
        )}
      </div>

      {/* 私信入口 */}
      <Link
        href="/messages"
        className="flex items-center justify-between bg-white rounded-lg border p-4 hover:border-primary transition-colors"
      >
        <span className="flex items-center gap-3">
          <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span className="text-sm font-medium text-gray-800">{t("profile.goMessages")}</span>
        </span>
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {saveMsg && !editing && (
        <p className="text-xs text-green-600 text-center">{saveMsg}</p>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="text-gray-800 break-all">{value}</span>
    </div>
  );
}

function fmtDate(iso: string | undefined, locale: string): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString(locale === "en" ? "en-US" : locale === "hk" ? "zh-HK" : "zh-CN");
  } catch {
    return iso.slice(0, 10);
  }
}
