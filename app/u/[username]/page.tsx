"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface PublicProfile {
  login: string;
  displayName: string;
  bio: string;
  avatar: string;
  isOwner: boolean;
}

interface Viewer {
  login?: string;
  creator?: boolean;
}

export default function PublicProfilePage() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const username = (pathname || "").split("/").filter(Boolean).pop() || "";

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!username) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setProfile(null);
    Promise.all([
      fetch(`/api/users/${encodeURIComponent(username)}`)
        .then((r) => (r.ok ? r.json() : r.status === 404 ? { __notFound: true } : null))
        .catch(() => null),
      fetch("/api/me")
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([p, m]: [any, any]) => {
        if (cancelled) return;
        if (!p || p.__notFound) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setProfile(p as PublicProfile);
        if (m) setViewer({ login: m.visitor?.login, creator: m.creator });
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-500">{t("profile.loading")}</div>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="text-gray-500">{t("profile.publicNotFound")}</div>
        <Link href="/" className="text-primary hover:underline text-sm">
          {t("nav.home") || "返回首页"}
        </Link>
      </div>
    );
  }

  // 规则 4：仅当被访问者是站长、且当前访问者为已登录用户（非站长本人）时，才显示「发私信」按钮
  const canMessage =
    !!viewer?.login &&
    profile.isOwner &&
    viewer.login.toLowerCase() !== profile.login.toLowerCase();

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6 py-2 sm:py-0">
      <div className="flex items-center gap-3 sm:gap-4">
        {profile.avatar ? (
          <Image
            src={profile.avatar}
            alt=""
            width={64}
            height={64}
            unoptimized
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-gray-200"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary flex items-center justify-center text-xl font-bold text-white">
            {(profile.displayName || profile.login).slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
            {profile.displayName || profile.login}
          </h1>
          <p className="text-gray-500 text-sm">@{profile.login}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-2 sm:mb-3">
          {t("profile.basicInfo")}
        </h2>
        {profile.bio ? (
          <p className="text-sm text-gray-800 whitespace-pre-wrap break-words">
            {profile.bio}
          </p>
        ) : (
          <p className="text-sm text-gray-400">{t("profile.noBio") || "暂无简介"}</p>
        )}
      </div>

      {/* 发私信入口：仅站长主页 + 已登录访客可见 */}
      {canMessage && (
        <button
          onClick={() => router.push(`/messages?to=${encodeURIComponent(profile.login)}`)}
          className="w-full flex items-center justify-center gap-2 bg-primary text-white rounded-lg border p-4 hover:opacity-90 transition-opacity font-medium"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          {t("profile.sendDm")}
        </button>
      )}

      <Link
        href="/messages"
        className="flex items-center justify-between bg-white rounded-lg border p-4 hover:border-primary transition-colors"
      >
        <span className="text-sm font-medium text-gray-800">{t("profile.goMessages")}</span>
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </Link>
    </div>
  );
}
