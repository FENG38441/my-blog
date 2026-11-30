"use client";

import { useMemo, useState } from "react";
import type { Article, Video, WorkItem } from "@/lib/data";
import WorksVideoCard from "./WorksVideoCard";
import ArticleCard from "./ArticleCard";
import { BrandIcon } from "./BrandIcon";
import { useI18n } from "@/components/LanguageProvider";

const BILIBILI_SPACE_URL = "https://space.bilibili.com/633007744";
const KUAISHOU_PROFILE_URL = "https://www.kuaishou.com/profile/3xu5dpk5yyt3ska";
const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@%E7%B2%BE%E7%A5%9E%E5%B0%8F%E5%A4%A5";

interface Props {
  works: WorkItem[];
  initialQuery?: string;
  initialType?: TypeFilter;
}

type TypeFilter = "all" | "video" | "article";

const PAGE_SIZE = 12;

export default function WorksPageClient({
  works,
  initialQuery = "",
  initialType = "all",
}: Props) {
  const { t } = useI18n();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(initialType);
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return works.filter((w) => {
      if (typeFilter !== "all" && w.type !== typeFilter) return false;
      if (!q) return true;
      const haystack = [
        "title" in w ? w.title : "",
        "description" in w ? w.description : "",
        "summary" in w ? w.summary || "" : "",
        ...(w.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [works, typeFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const tabs: { key: TypeFilter; label: string }[] = [
    { key: "all", label: t("works.tabs.all") },
    { key: "video", label: t("works.tabs.video") },
    { key: "article", label: t("works.tabs.article") },
  ];

  const goToPage = (p: number) => {
    setPage(Math.max(1, Math.min(p, totalPages)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (works.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6 sm:p-10 text-center text-gray-500 dark:text-gray-400">
        {t("works.empty")}
      </div>
    );
  }

  return (
    <section>
      {/* 搜索 + 筛选 */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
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
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t("works.search")}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
          />
          {query && (
            <button
              onClick={() => {
                setQuery("");
                setPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              aria-label={t("works.clearSearch")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 py-1 no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTypeFilter(t.key);
                setPage(1);
              }}
              className={`shrink-0 px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors min-h-[40px] ${
                typeFilter === t.key
                  ? "bg-primary text-white"
                  : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}

          {/* B站空间入口（紧跟标签组） */}
          <a
            href={BILIBILI_SPACE_URL}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-md text-sm font-medium min-h-[40px] bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-[#00A1D6] hover:text-[#00A1D6] transition-colors"
          >
            <BrandIcon name="SiBilibili" size={16} />
            {t("works.bilibili")}
          </a>

          {/* 快手个人页入口 */}
          <a
            href={KUAISHOU_PROFILE_URL}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-md text-sm font-medium min-h-[40px] bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-[#FF4906] hover:text-[#FF4906] transition-colors"
          >
            <BrandIcon name="SiKuaishou" size={16} />
            {t("works.kuaishou")}
          </a>

          {/* YouTube 频道入口 */}
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-md text-sm font-medium min-h-[40px] bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-[#FF0000] hover:text-[#FF0000] transition-colors"
          >
            <BrandIcon name="SiYoutube" size={16} />
            {t("works.youtube")}
          </a>
        </div>
      </div>

      {/* 结果列表 */}
      {paged.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6 sm:p-10 text-center text-gray-500 dark:text-gray-400">
          {query
            ? t("works.noResults")
            : t("works.emptyFilter")}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {paged.map((item, i) =>
            item.type === "video" ? (
              <WorksVideoCard
                key={item.id}
                video={item as Video}
                priority={i === 0 && currentPage === 1}
              />
            ) : (
              <ArticleCard
                key={(item as Article).slug}
                article={item as Article}
                priority={i === 0 && currentPage === 1}
              />
            )
          )}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-1.5 mt-8" aria-label="Pagination">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="px-3 py-2 rounded-md text-sm font-medium text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            ←
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => goToPage(p)}
              className={`w-9 h-9 rounded-md text-sm font-medium transition-colors ${
                p === currentPage
                  ? "bg-primary text-white"
                  : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="px-3 py-2 rounded-md text-sm font-medium text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            →
          </button>
        </nav>
      )}
    </section>
  );
}
