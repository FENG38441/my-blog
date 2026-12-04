import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SmartVideoPlayer from "@/components/SmartVideoPlayer";
import EngagementBar from "@/components/EngagementBar";
import ActionBar from "@/components/ActionBar";
import RecommendedArticles, { type RecommendItem } from "@/components/RecommendedArticles";
import AuthorIntroCard from "@/components/AuthorIntroCard";
import { getVideoByIdAsync, getRelatedVideosAsync, getCreatorArticlesAsync } from "@/lib/data";
import { getT } from "@/lib/i18n-server";
import { SITE_URL } from "@/lib/site";
// Cloudflare Pages 仅支持 Edge Runtime；数据走 D1（生产）或静态 JSON 快照（本地 dev）
export const runtime = "edge";

// 内容来自 D1，发布后需立即生效，因此不走 ISR 静态缓存。
// （OpenNext 默认 incrementalCache 为 dummy，ISR 写入缓存会抛错导致详情页 500）
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const t = await getT();
  const video = await getVideoByIdAsync(decodeURIComponent(slug));
  if (!video) return { title: t("video.notFound") };
  return {
    title: video.title,
    description: video.description,
    openGraph: {
      title: video.title,
      description: video.description,
      type: "video.other",
      url: `${SITE_URL}/videos/${video.id}`,
      images: [{ url: video.coverImage, width: 1200, height: 630, alt: video.title }],
    },
  };
}

export default async function VideoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const t = await getT();
  const video = await getVideoByIdAsync(decodeURIComponent(slug));
  if (!video) notFound();

  const relatedVideos = await getRelatedVideosAsync(video.id, 12);
  const recentArticles = await getCreatorArticlesAsync();
  const recommended: RecommendItem[] = [
    ...relatedVideos.map((v) => ({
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
    ...recentArticles.slice(0, 12).map((a) => ({
      href: `/works/articles/${a.slug}`,
      title: a.title,
      coverImage: a.coverImage,
      date: a.date,
      type: "article" as const,
    })),
  ];

  return (
    <div className="py-2 sm:py-0">
      <Link href="/" className="text-xs sm:text-sm text-primary hover:underline">
        {t("video.back")}
      </Link>

      <div className="mt-4 sm:mt-6 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-start gap-4 md:gap-6">
          {/* 左侧操作按钮（移动端横排在上，桌面竖排在左） */}
          <div className="shrink-0 md:sticky md:top-24">
            <ActionBar
              workId={video.id}
              sharePath={`/videos/${video.id}`}
              title={video.title}
              kind="video"
            />
          </div>

          {/* 主内容列 */}
          <div className="flex-1 min-w-0">
            <SmartVideoPlayer video={video} />

            <div className="mt-4 sm:mt-6 bg-white rounded-lg sm:rounded-xl shadow p-4 sm:p-6">
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900 leading-snug">
                {video.title}
              </h1>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {video.youtubeUrl ? (
                  <span className="px-2 py-0.5 bg-red-600 text-white text-xs rounded font-medium">YouTube</span>
                ) : video.bilibiliUrl ? (
                  <span className="px-2 py-0.5 bg-pink-500 text-white text-xs rounded font-medium">B 站</span>
                ) : (
                  <span className="px-2 py-0.5 bg-gray-500 text-white text-xs rounded font-medium">本地</span>
                )}
                <span className="text-xs sm:text-sm text-gray-500">
                  {t("video.publishDate", { date: video.date })}
                </span>
              </div>
              <p className="text-gray-600 mt-2 sm:mt-3 leading-relaxed text-sm sm:text-base">
                {video.description}
              </p>
            </div>

            {/* 评论区在主内容列最下面 */}
            <div className="mt-5 sm:mt-6">
              <EngagementBar workId={video.id} />
            </div>
          </div>

        {/* 右侧推荐影片栏 */}
        <aside className="hidden lg:block w-[240px] shrink-0 self-start h-fit">
          <div className="sticky top-24 flex flex-col gap-4">
            <AuthorIntroCard />
            <RecommendedArticles items={recommended} heading={t("recommend.mixed")} searchHref="/works" />
          </div>
        </aside>
        </div>
      </div>
    </div>
  );
}
