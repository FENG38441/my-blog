import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SmartVideoPlayer from "@/components/SmartVideoPlayer";
import VideoCard from "@/components/VideoCard";
import EngagementBar from "@/components/EngagementBar";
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

  const related = await getRelatedVideosAsync(video.id, 3);

  return (
    <div className="py-2 sm:py-0">
      <Link href="/" className="text-xs sm:text-sm text-primary hover:underline">
        {t("video.back")}
      </Link>

      <div className="mt-4 sm:mt-6">
        <SmartVideoPlayer video={video} />
      </div>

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

      {related.length > 0 && (
        <section className="mt-8 sm:mt-12">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-5">
            {t("video.related")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {related.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}

      <EngagementBar workId={video.id} />
    </div>
  );
}
