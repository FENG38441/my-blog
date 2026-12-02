import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCreatorArticleBySlugAsync, getCreatorArticlesAsync, getCreatorVideosAsync } from "@/lib/data";
import MdxContent from "@/components/MdxContent";
import EngagementBar from "@/components/EngagementBar";
import ActionBar from "@/components/ActionBar";
import RecommendedArticles, { type RecommendItem } from "@/components/RecommendedArticles";
import AuthorIntroCard from "@/components/AuthorIntroCard";
import { getT } from "@/lib/i18n-server";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import { extractMarkdownImageUrls, getImageDims } from "@/lib/imageMeta";
import { getAuthorProfile } from "@/lib/account";
export const runtime = "edge";

// 内容来自 D1，发布后需立即生效，因此不走 ISR 静态缓存。
// （OpenNext 默认 incrementalCache 为 dummy，ISR 写入缓存会抛错导致详情页 500）
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getT();
  const article = await getCreatorArticleBySlugAsync(slug);
  if (!article) return { title: t("articles.notFound") };
  const plainText = (article.description || article.content || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/[#*`\-\n]/g, " ")
    .trim();
  return {
    title: article.title,
    description: plainText.slice(0, 160),
    openGraph: {
      title: article.title,
      description: plainText.slice(0, 160),
      type: "article",
      publishedTime: article.date,
      url: `${SITE_URL}/works/articles/${article.slug}`,
      images: [
        {
          url:
            article.content.match(FIRST_IMAGE_RE)?.[1] || article.coverImage,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
  };
}

// 提取正文第一张图片作为封面，并从正文中移除，避免同一张图重复显示
const FIRST_IMAGE_RE = /!\[[^\]]*\]\(([^)\s]+)\)/;

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getCreatorArticleBySlugAsync(slug);
  if (!article) notFound();

  const coverSrc =
    article.content.match(FIRST_IMAGE_RE)?.[1] || article.coverImage;
  const bodySource = article.content.replace(FIRST_IMAGE_RE, "");
  const hasCover = !!(coverSrc && coverSrc.trim());
  const hasBody = !!(bodySource && bodySource.trim());

  // SSR 预探测正文图片真实尺寸，供 MdxContent 给 <img> 注入 width/height
  const imageDims = await getImageDims(extractMarkdownImageUrls(bodySource));
  const author = await getAuthorProfile();

  // 推荐：同分类优先，其次最新，排除当前文章
  const allArticles = await getCreatorArticlesAsync();
  const relatedArticles: RecommendItem[] = allArticles
    .filter((a) => a.slug !== slug)
    .sort((a, b) => {
      const aSame = a.category === article.category ? 1 : 0;
      const bSame = b.category === article.category ? 1 : 0;
      if (aSame !== bSame) return bSame - aSame;
      return (b.date ?? "").localeCompare(a.date ?? "");
    })
    .slice(0, 10)
    .map((a) => ({
      href: `/works/articles/${a.slug}`,
      title: a.title,
      coverImage: a.coverImage,
      date: a.date,
      type: "article" as const,
    }));
  const recentVideos = await getCreatorVideosAsync();
  const recommended: RecommendItem[] = [
    ...relatedArticles,
    ...recentVideos.slice(0, 10).map((v) => ({
      href: `/videos/${v.id}`,
      title: v.title,
      coverImage: v.coverImage,
      date: v.date,
      type: "video" as const,
      platform: (v.youtubeUrl ? "youtube" : v.bilibiliUrl ? "bilibili" : undefined) as
        | "youtube"
        | "bilibili"
        | undefined,
    })),
  ];

  const t = await getT();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: plainTextDesc(article),
    datePublished: article.date,
    image: coverSrc,
    url: `${SITE_URL}/works/articles/${article.slug}`,
    author: { "@type": "Person", name: author.name },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };

  return (
    <article className="py-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-start gap-4 md:gap-6">
          {/* 左侧操作按钮（移动端横排在上，桌面竖排在左） */}
          <div className="shrink-0 md:sticky md:top-24">
            <ActionBar
              workId={article.id}
              sharePath={`/works/articles/${slug}`}
              title={article.title}
              kind="article"
            />
          </div>

          {/* 主内容列 */}
          <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 mb-3 sm:mb-4">
            <Link href={`/u/${encodeURIComponent(author.name || "精神小伙")}`} className="flex items-center gap-2.5 group">
            {author.avatar && (
              <Image
                src={
                  author.avatar.includes("googleusercontent.com")
                    ? "/logo.png"
                    : author.avatar
                }
                alt={author.name}
                width={36}
                height={36}
                unoptimized
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover ring-1 ring-gray-200 dark:ring-gray-700"
              />
            )}
            <div className="text-xs sm:text-sm text-gray-500">
              <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary transition-colors">
                {author.name}
              </span>
              <span className="mx-1.5">·</span>
              <span>{article.date}</span>
            </div>
            </Link>
          </div>
          <h1 className="text-xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6 leading-tight">
            {article.title}
          </h1>

          {/* 封面图 / 占位横幅 */}
          {hasCover ? (
            <div className="relative aspect-video rounded-lg sm:rounded-xl overflow-hidden bg-gray-100">
              <Image
                src={coverSrc}
                alt={article.title}
                fill
                unoptimized
                className="w-full h-full object-cover"
                sizes="(max-width: 896px) 100vw, 896px"
                priority
              />
            </div>
          ) : (
            <div className="relative aspect-video rounded-lg sm:rounded-xl overflow-hidden bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 dark:from-indigo-600 dark:via-purple-600 dark:to-pink-600 flex items-center justify-center px-6">
              <div className="absolute inset-0 bg-black/10 dark:bg-black/20" />
              <h2 className="relative z-10 text-white text-xl sm:text-3xl md:text-4xl font-bold text-center leading-snug drop-shadow-lg max-w-3xl">
                {article.title}
              </h2>
            </div>
          )}

          {/* 摘要 */}
          {article.description && (
            <div className="mt-5 sm:mt-6 p-4 sm:p-5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border-l-4 border-primary text-gray-700 dark:text-gray-300 text-sm sm:text-base leading-relaxed">
              {article.description}
            </div>
          )}

          {/* 互动区移到正文之后 */}
          <div className="mt-6 sm:mt-8">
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
            {hasBody ? (
              <MdxContent source={bodySource} dims={imageDims} />
            ) : (
              <div className="py-12 sm:py-16 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                  </svg>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base">
                  {t("article.emptyBody") || "正文即将更新，请耐心等待~"}
                </p>
              </div>
            )}
          </div>

          {/* 互动区：浏览/点赞/评论 — 正文之后 */}
          <div className="mt-5 sm:mt-6">
            <EngagementBar workId={article.id} />
          </div>
        </div>

        {/* 右侧推荐栏 */}
        <aside className="hidden lg:block w-[240px] shrink-0 self-start h-fit">
          <div className="sticky top-24 flex flex-col gap-4">
            <AuthorIntroCard />
            <RecommendedArticles items={recommended} heading={t("recommend.mixed")} searchHref="/works" />
          </div>
        </aside>
      </div>
      </div>
    </article>
  );
}

function plainTextDesc(a: { description?: string; content?: string }) {
  return ((a as Record<string, unknown>).description as string || a.content || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/[#*`\-\n]/g, " ")
    .trim()
    .slice(0, 160);
}
