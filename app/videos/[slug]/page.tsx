export const runtime = "edge";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import VideoPlayer from "@/components/VideoPlayer";
import VideoCard from "@/components/VideoCard";
import EngagementBar from "@/components/EngagementBar";
import { getVideosAsync, getVideoByIdAsync, getRelatedVideosAsync } from "@/lib/data";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const videos = await getVideosAsync();
  return videos.map((v) => ({ slug: v.id }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const t = getT();
  const video = await getVideoByIdAsync(params.slug);
  if (!video) return { title: t("video.notFound") };
  return {
    title: video.title,
    description: video.description,
  };
}

export default async function VideoDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const t = getT();
  const video = await getVideoByIdAsync(params.slug);
  if (!video) notFound();

  const related = await getRelatedVideosAsync(video.id, 3);

  return (
    <div>
      <Link href="/works/videos" className="text-sm text-primary hover:underline">
        {t("video.back")}
      </Link>

      <div className="mt-6">
        <VideoPlayer url={video.videoUrl} />
      </div>

      <div className="mt-6 bg-white rounded-xl shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">{video.title}</h1>
        <p className="text-gray-600 mt-3 leading-relaxed">{video.description}</p>
        <p className="text-sm text-gray-400 mt-4">{t("video.publishDate", { date: video.date })}</p>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-gray-900 mb-5">{t("video.related")}</h2>
          <div className="grid grid-cols-3 gap-6">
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
