"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useI18n } from "@/components/LanguageProvider";
import FollowerWall from "@/components/FollowerWall";
import FollowButton from "@/components/FollowButton";
import {
  SITE_NAME,
  YOUTUBE_SUBSCRIBE_URL,
  KUAISHOU_HOME_URL,
} from "@/lib/site";
import { BrandIcon } from "@/components/BrandIcon";

interface FollowInfo {
  count: number;
  following: boolean;
}

export default function FollowSection() {
  const { t } = useI18n();
  const [follow, setFollow] = useState<FollowInfo | null>(null);
  const [authed, setAuthed] = useState<null | boolean>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/follow")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: FollowInfo | null) => {
        if (!cancelled && data) setFollow(data);
      })
      .catch(() => {});
    fetch("/api/me")
      .then((r) => r.json() as Promise<{ visitor?: unknown; creator?: unknown }>)
      .then((d) => setAuthed(!!d.visitor || !!d.creator))
      .catch(() => setAuthed(false));
    /* 任意关注入口 toggle 后广播，圆形头像 ring 高亮同步 */
    const loadFollow = () => {
      fetch("/api/follow")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: FollowInfo | null) => {
          if (!cancelled && data) setFollow(data);
        })
        .catch(() => {});
    };
    window.addEventListener("follow-changed", loadFollow);
    return () => {
      cancelled = true;
      window.removeEventListener("follow-changed", loadFollow);
    };
  }, []);

  const toggleFollow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/follow", { method: "POST" });
      if (res.ok) {
        const d = (await res.json()) as FollowInfo;
        setFollow(d);
        /* 圆形头像 toggle 后同样广播，按钮与头像墙同步 */
        window.dispatchEvent(new Event("follow-changed"));
      } else if (res.status === 401) {
        window.location.href = "/login";
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="h-full">
      {/* 关注本站 */}
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6 flex flex-col justify-between h-full">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          {t("follow.title")}
        </h2>
        <div className="flex items-center gap-4 mt-4">
          {authed === null ? (
            <Image
              src="/logo-64.webp"
              alt={SITE_NAME}
              width={64}
              height={64}
              className="w-16 h-16 shrink-0 rounded-full border border-gray-200 dark:border-gray-700"
            />
          ) : authed ? (
            <button
              onClick={toggleFollow}
              disabled={busy}
              title={follow?.following ? t("follow.followed") : t("follow.followSite")}
              className="shrink-0 rounded-full cursor-pointer disabled:cursor-default"
            >
              <Image
                src="/logo-64.webp"
                alt={SITE_NAME}
                width={64}
                height={64}
                className={`w-16 h-16 rounded-full border border-gray-200 dark:border-gray-700 transition-opacity ${
                  follow?.following ? "opacity-90 ring-2 ring-primary" : ""
                }`}
              />
            </button>
          ) : (
            <Link
              href="/login"
              title={t("follow.followLogin")}
              className="shrink-0 rounded-full"
            >
              <Image
                src="/logo-64.webp"
                alt={SITE_NAME}
                width={64}
                height={64}
                className="w-16 h-16 rounded-full border border-gray-200 dark:border-gray-700"
              />
            </Link>
          )}
          <div className="min-w-0">
            <a
              href="/works"
              className="font-semibold text-gray-900 dark:text-gray-100 hover:text-primary transition-colors"
            >
              {t("nav.works")}
            </a>
          </div>
        </div>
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
