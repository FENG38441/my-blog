export const runtime = "edge";

import type { Metadata } from "next";
import { getCreatorArticlesAsync } from "@/lib/data";
import WorksPageClient from "@/components/WorksPageClient";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return { title: t("articles.title"), description: t("works.desc") };
}

export default async function ArticlesPage() {
  const t = getT();
  const articles = (await getCreatorArticlesAsync()).map((a) => ({ ...a, type: "article" as const }));

  return (
    <div className="py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">
        {t("articles.title")}
      </h1>
      <WorksPageClient works={articles} />
    </div>
  );
}
