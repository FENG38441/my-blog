"use client";

import { useMemo, useState } from "react";
import type { Article, Video, WorkItem } from "@/lib/data";
import WorksVideoCard from "./WorksVideoCard";
import ArticleCard from "./ArticleCard";
import { useI18n } from "@/components/LanguageProvider";

interface Props {
  works: WorkItem[];
}

type TypeFilter = "all" | "video" | "article";

export default function WorksPageClient({ works }: Props) {
  const { t } = useI18n();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  const filtered = useMemo(() => {
    if (typeFilter === "all") return works;
    return works.filter((w) => w.type === typeFilter);
  }, [works, typeFilter]);

  const tabs: { key: TypeFilter; label: string }[] = [
    { key: "all", label: t("works.tabs.all") },
    { key: "video", label: t("works.tabs.video") },
    { key: "article", label: t("works.tabs.article") },
  ];

  if (works.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 sm:p-10 text-center text-gray-500">
        {t("works.empty")}
      </div>
    );
  }

  return (
    <section>
      <div className="flex items-center gap-2 mb-6 overflow-x-auto -mx-1 px-1 py-1 no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTypeFilter(t.key)}
            className={`shrink-0 px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors min-h-[40px] ${
              typeFilter === t.key
                ? "bg-primary text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-6 sm:p-10 text-center text-gray-500">
          {t("works.emptyFilter")}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filtered.map((item) =>
            item.type === "video" ? (
              <WorksVideoCard key={item.id} video={item as Video} />
            ) : (
              <ArticleCard key={(item as Article).slug} article={item as Article} />
            )
          )}
        </div>
      )}
    </section>
  );
}
