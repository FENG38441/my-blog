"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";

export interface RecommendItem {
  /** 完整链接路径，如 /works/articles/xxx 或 /videos/xxx */
  href: string;
  title: string;
  coverImage?: string;
  date?: string;
  /** 内容类型（用于显示「视频/文章」标签） */
  type?: "video" | "article";
  /** 视频平台（用于徽章） */
  platform?: "youtube" | "bilibili";
}

export default function RecommendedArticles({
  items,
  heading,
  searchHref = "/works",
}: {
  items: RecommendItem[];
  heading: string;
  /** 回车跳转的搜索落地页，默认 /works */
  searchHref?: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((a) => a.title.toLowerCase().includes(q));
  }, [items, query]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      const joiner = searchHref.includes("?") ? "&" : "?";
      router.push(`${searchHref}${joiner}q=${encodeURIComponent(query.trim())}`);
    }
  };

  if (items.length === 0) return null;

  return (
    <div className="rounded-xl border border-gray-200 dark:border-[#3B3B3B] bg-white dark:bg-[#1F1F1F] p-3">
      {/* 搜索框 */}
      <div className="relative mb-2.5">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("sidebar.searchPlaceholder")}
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-gray-200 dark:border-[#3B3B3B] bg-gray-50 dark:bg-[#252525] text-gray-800 dark:text-[#E8E8E8] placeholder-gray-400 dark:placeholder-[#6A6A6A] focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            aria-label={t("works.clearSearch")}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <h3 className="text-sm font-bold text-gray-900 dark:text-[#F5F5F5] mb-2.5">
        {heading}
      </h3>

      {filtered.length === 0 ? (
        <p className="text-xs text-gray-500 dark:text-[#ADADAD] py-4 text-center">
          {t("sidebar.searchNoResults")}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="flex gap-2 group"
            >
              <div className="relative w-[72px] h-[54px] shrink-0 rounded-md overflow-hidden bg-gray-100 dark:bg-[#2C2C2C]">
                {a.coverImage && (
                  <Image
                    src={a.coverImage}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="72px"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium leading-snug text-gray-800 dark:text-[#E8E8E8] line-clamp-2 group-hover:text-primary transition-colors">
                  {a.type && (
                    <span
                      className={`mr-1 rounded px-1 text-[10px] font-medium ${
                        a.type === "video"
                          ? "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                          : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                      }`}
                    >
                      {a.type === "video" ? t("card.video") : t("card.article")}
                    </span>
                  )}
                  {a.platform === "youtube" && (
                    <span className="mr-1 rounded px-1 text-[10px] font-medium bg-red-600 text-white">
                      YouTube
                    </span>
                  )}
                  {a.platform === "bilibili" && (
                    <span className="mr-1 rounded px-1 text-[10px] font-medium bg-pink-500 text-white">
                      B 站
                    </span>
                  )}
                  {a.title}
                </p>
                {a.date && (
                  <span className="text-[11px] text-gray-500 dark:text-[#ADADAD]">
                    {a.date}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
