export const runtime = "edge";

import type { Metadata } from "next";
import Image from "next/image";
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
  return {
    title: article.title,
    description: article.summary || article.content.slice(0, 120),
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
    <article className="py-10">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
          <span>{article.date}</span>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-6">{article.title}</h1>
      </div>
      <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-100 max-w-4xl mx-auto">
        <Image
          src={coverSrc}
          alt={article.title}
          fill
          className="object-cover"
        />
      </div>
      <div className="mt-8 max-w-4xl mx-auto">
        {(article.tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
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
