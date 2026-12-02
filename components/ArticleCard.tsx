"use client";

import Image from "next/image";
import Link from "next/link";
import type { Article } from "@/lib/data";
import { useI18n } from "@/components/LanguageProvider";
import WorkStats from "@/components/WorkStats";
import ShareMenu from "@/components/ShareMenu";

interface Props {
  article: Article;
  /** 首屏首卡 true：head 高优预载 + eager，消除 lazy 发现延迟（LCP） */
  priority?: boolean;
}

export default function ArticleCard({ article, priority = false }: Props) {
  const { t } = useI18n();
  return (
    <Link
      href={`/works/articles/${article.slug}`}
      className="group block bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-video bg-gray-100 overflow-hidden">
        {/* next-on-pages 的 /_next/image 为无压缩直通且多一层 worker 延迟，
            故 unoptimized 直连 /r2/ 原路径 */}
        <Image
          src={article.coverImage}
          alt={article.title}
          fill
          priority={priority}
          unoptimized
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      <div className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">
            {t("card.article")}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{article.date}</span>
        </div>
        <h2 className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-1 group-hover:text-primary transition-colors">
          {article.title}
        </h2>
        {article.description && (
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">
            {article.description}
          </p>
        )}
        {(article.tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {(article.tags ?? []).map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2">
          <WorkStats workId={article.id} />
          <ShareMenu
            path={`/works/articles/${article.slug}`}
            title={article.title}
          />
        </div>
      </div>
    </Link>
  );
}
