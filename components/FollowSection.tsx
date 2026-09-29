"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useI18n } from "@/components/LanguageProvider";
import FollowerWall from "@/components/FollowerWall";
import FollowButton from "@/components/FollowButton";
import {
  YOUTUBE_SUBSCRIBE_URL,
  KUAISHOU_HOME_URL,
  YOUTUBE_JOINED_YEAR,
  YOUTUBE_VIDEO_COUNT,
} from "@/lib/site";
import { BrandIcon } from "@/components/BrandIcon";

export default function FollowSection() {
  const { t } = useI18n();
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/site/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { totalViews: number } | null) => {
        if (!cancelled && d) setViews(d.totalViews);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="h-full">
      {/* 关注本站 */}
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6 flex flex-col justify-between h-full">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          {t("follow.title")}
        </h2>
        {/* YouTube 影片入口：封面图 + 标题 + 元信息（参考视频卡排版） */}
        <a href="/works" className="group mt-4 block">
          <div className="relative aspect-video overflow-hidden rounded-lg">
            <Image
              src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Modern%20tech%20YouTube%20video%20cover%2C%20dark%20blue%20coding%20screen%20with%20glowing%20code%2C%20VPS%20server%20room%20background%2C%20neon%20cyan%20accents%2C%20cinematic%20lighting%2C%20professional%20thumbnail%20design&image_size=landscape_16_9"
              alt={t("nav.works")}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-12 w-16 items-center justify-center rounded-xl bg-black/60 text-white transition-colors group-hover:bg-red-600/90">
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </span>
          </div>
          <h3 className="mt-3 text-lg font-bold text-gray-900 dark:text-gray-100 group-hover:text-primary transition-colors">
            {t("nav.works")}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5z" />
              </svg>
              {t("follow.joined").replace("{year}", YOUTUBE_JOINED_YEAR)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path d="M4 6h16a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zm4.5 3.5v5l4.5-2.5-4.5-2.5z" />
              </svg>
              {t("follow.videoCount").replace("{n}", String(YOUTUBE_VIDEO_COUNT))}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
              <path d="M12 4.5C7 4.5 2.7 7.6 1 12c1.7 4.4 6 7.5 11 7.5s9.3-3.1 11-7.5c-1.7-4.4-6-7.5-11-7.5zM12 17a5 5 0 110-10 5 5 0 010 10zm0-8a3 3 0 100 6 3 3 0 000-6z" />
            </svg>
            {views === null
              ? "…"
              : t("follow.viewTimes").replace(
                  "{n}",
                  views.toLocaleString()
                )}
          </div>
        </a>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
          {t("site.desc")}
        </p>
        <FollowerWall />
        <FollowButton className="mt-5" />
        <div className="flex gap-2 mt-3">
          <a
            href={YOUTUBE_SUBSCRIBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:border-[#FF0000] hover:text-[#FF0000] transition-colors"
          >
            <BrandIcon name="SiYoutube" size={16} />
            {t("follow.subscribe")}
          </a>
          <a
            href={KUAISHOU_HOME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:border-[#FF4906] hover:text-[#FF4906] transition-colors"
          >
            <BrandIcon name="SiKuaishou" size={16} />
            {t("follow.kuaishou")}
          </a>
        </div>
      </div>

    </section>
  );
}
