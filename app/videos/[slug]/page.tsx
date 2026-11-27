import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SmartVideoPlayer from "@/components/SmartVideoPlayer";
import EngagementBar from "@/components/EngagementBar";
import ActionBar from "@/components/ActionBar";
import RecommendedArticles, { type RecommendItem } from "@/components/RecommendedArticles";
import { getVideoByIdAsync, getRelatedVideosAsync } from "@/lib/data";
import { getT } from "@/lib/i18n-server";
import { SITE_URL } from "@/lib/site";
// 本地 dev 下 Edge runtime 读不到 fs 最新 JSON，改用 Node runtime
// 生产环境走 D1，Node runtime 同样 OK（不需要 fs）
export const runtime = "nodejs";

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

  const related = await getRelatedVideosAsync(video.id, 5);
  const recommended: RecommendItem[] = related.map((v) => ({
    href: `/videos/${v.id}`,
    title: v.title,
    coverImage: v.coverImage,
    date: v.date,
  }));

  return (
    <div className="py-2 sm:py-0">
      <Link href="/" className="text-xs sm:text-sm text-primary hover:underline">
        {t("video.back")}
      </Link>

      {/* 左侧悬浮竖排按钮（< md 屏宽显示） */}
      <ActionBar
        workId={video.id}
        sharePath={`/videos/${video.id}`}
        title={video.title}
        kind="video"
        layout="vertical"
      />

      <div className="mt-4 sm:mt-6 max-w-6xl mx-auto px-4 sm:px-6 md:grid md:grid-cols-[minmax(0,1fr)_240px] md:gap-6 lg:gap-10">
        {/* 主内容列 */}
        <div className="min-w-0">
          <SmartVideoPlayer video={video} />

          <div className="mt-4 sm:mt-6 bg-white rounded-lg sm:rounded-xl shadow p-4 sm:p-6">
            <h1 className="text-lg sm:text-2xl font-bold text-gray-900 leading-snug">
              {video.title}
            </h1>
            <p className="text-gray-600 mt-2 sm:mt-3 leading-relaxed text-sm sm:text-base">
              {video.description}
            </p>
            <p className="text-xs sm:text-sm text-gray-500 mt-3 sm:mt-4">
              {t("video.publishDate", { date: video.date })}
            </p>
          </div>

          <EngagementBar workId={video.id} />
        </div>

        {/* 右侧推荐影片栏 + 贴在左侧的横排操作按钮（md+） */}
        <aside className="hidden md:block">
          <div className="sticky top-24 relative">
            <ActionBar
              workId={video.id}
              sharePath={`/videos/${video.id}`}
              title={video.title}
              kind="video"
              layout="horizontal"
            />
            <RecommendedArticles items={recommended} heading={t("video.recommend")} searchHref="/works?type=video" />
          </div>
        </aside>
      </div>
    </div>
  );
}
