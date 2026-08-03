export const runtime = "edge";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCreatorArticlesAsync, getCreatorArticleBySlugAsync } from "@/lib/data";
import MdxContent from "@/components/MdxContent";
import EngagementBar from "@/components/EngagementBar";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

interface Props {
  params: { slug: string };
}

export async function generateStaticParams() {
  const articles = await getCreatorArticlesAsync();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getT();
  const article = await getCreatorArticleBySlugAsync(params.slug);
  if (!article) return { title: t("articles.notFound") };
  const plainText = (article.summary || article.content || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/[#*`\-\n]/g, " ")
    .trim();
  return {
    title: article.title,
    description: plainText.slice(0, 160),
  };
}

// 提取正文第一张图片作为封面，并从正文中移除，避免同一张图重复显示
const FIRST_IMAGE_RE = /!\[[^\]]*\]\(([^)\s]+)\)/;

export default async function ArticlePage({ params }: Props) {
  const article = await getCreatorArticleBySlugAsync(params.slug);
  if (!article) notFound();

  const coverSrc =
    article.content.match(FIRST_IMAGE_RE)?.[1] || article.coverImage;
  const bodySource = article.content.replace(FIRST_IMAGE_RE, "");

  return (
    <article className="py-6 sm:py-10">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-gray-500 mb-2 sm:mb-3">
          <span>{article.date}</span>
        </div>
        <h1 className="text-xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6 leading-tight">
          {article.title}
        </h1>
      </div>
      <div className="relative aspect-video rounded-lg sm:rounded-xl overflow-hidden bg-gray-100 max-w-4xl mx-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverSrc}
          alt={article.title}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="mt-6 sm:mt-8 max-w-4xl mx-auto">
        {(article.tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6 sm:mb-8">
            {(article.tags ?? []).map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <MdxContent source={bodySource} />
      </div>
      <EngagementBar workId={article.id} />
    </article>
  );
}
