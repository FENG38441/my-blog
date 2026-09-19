"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface ProfileData {
  provider: string;
  profile: {
    login: string;
    name: string;
    avatar: string;
    bio: string;
    company: string;
    blog: string;
    location: string;
    email: string;
    publicRepos: number;
    publicGists: number;
    followers: number;
    following: number;
    createdAt: string;
  };
  emails: Array<Record<string, unknown>>;
  repos: Array<{
    fullName: string;
    description: string;
    url: string;
    stars: number;
    language: string;
    updatedAt: string;
  }>;
  organizations: Array<{
    login: string;
    avatar: string;
    description: string;
  }>;
}

export default function ProfilePage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const p = data.profile;

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6 py-2 sm:py-0">
      {/* 头部 */}
      <div className="flex items-center gap-3 sm:gap-4">
        {p.avatar ? (
          <Image
            src={p.avatar}
            alt=""
            width={64}
            height={64}
            unoptimized
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-gray-200"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-300 flex items-center justify-center text-xl font-bold text-white">
            {p.login.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-gray-900">{p.login}</h1>
          {p.name && p.name !== p.login && (
            <p className="text-gray-500 text-sm">{p.name}</p>
          )}
        </div>
      </div>

      {/* 基本信息 */}
      <div className="bg-white rounded-lg border p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-2 sm:mb-3">{t("profile.basicInfo")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-2 text-sm">
          {p.email && <InfoRow label={t("profile.email")} value={p.email} />}
          {p.bio && <InfoRow label={t("profile.bio")} value={p.bio} />}
          {p.company && <InfoRow label={t("profile.company")} value={p.company} />}
          {p.location && <InfoRow label={t("profile.location")} value={p.location} />}
          {p.blog && (
            <div className="col-span-1 sm:col-span-2 flex gap-2">
              <span className="text-gray-500 shrink-0">{t("profile.website")}</span>
              <a
                href={p.blog.startsWith("http") ? p.blog : `https://${p.blog}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline truncate"
              >
                {p.blog}
              </a>
            </div>
          )}
          <InfoRow label={t("profile.joinedAt")} value={fmtDate(p.createdAt, locale)} />
        </div>
      </div>

      {/* 统计 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t("profile.repos")} value={p.publicRepos ?? 0} />
        <StatCard label="Gists" value={p.publicGists ?? 0} />
        <StatCard label={t("profile.followers")} value={p.followers ?? 0} />
        <StatCard label={t("profile.following")} value={p.following ?? 0} />
      </div>

      {/* 组织 */}
      {data.organizations.length > 0 && (
        <div className="bg-white rounded-lg border p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-2 sm:mb-3">
            {t("profile.orgs")} ({data.organizations.length})
          </h2>
          <div className="space-y-2">
            {data.organizations.map((org) => (
              <div key={org.login} className="flex items-center gap-3">
                {org.avatar ? (
                  <Image
                    src={org.avatar}
                    alt=""
                    width={32}
                    height={32}
                    unoptimized
                    className="w-8 h-8 rounded"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-8 h-8 rounded bg-gray-200" />
                )}
                <div>
                  <div className="text-sm font-medium text-gray-800">
                    {org.login}
                  </div>
                  {org.description && (
                    <div className="text-xs text-gray-500">
                      {org.description}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 仓库 */}
      {data.repos.length > 0 && (
        <div className="bg-white rounded-lg border p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-2 sm:mb-3">
            {t("profile.repos")} ({data.repos.length})
          </h2>
          <div className="space-y-3">
            {data.repos.map((repo) => (
              <div key={repo.fullName} className="border-b pb-3 last:border-0 last:pb-0">
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-primary hover:underline break-all"
                >
                  {repo.fullName}
                </a>
                {repo.description && (
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                    {repo.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 text-xs text-gray-400">
                  {repo.language && <span>{repo.language}</span>}
                  {repo.stars > 0 && <span>★ {repo.stars}</span>}
                  <span>{fmtDate(repo.updatedAt, locale)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Email 列表 */}
      {data.emails.length > 0 && (
        <div className="bg-white rounded-lg border p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-2 sm:mb-3">{t("profile.emails")}</h2>
          <div className="space-y-1 text-sm text-gray-600">
            {data.emails.map((e, i) => (
              <div key={i}>{e.email as string}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="text-gray-800">{value}</span>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-lg border p-3 sm:p-4 text-center">
      <div className="text-xl sm:text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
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
