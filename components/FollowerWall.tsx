"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useI18n } from "@/components/LanguageProvider";

interface FollowerPublic {
  login: string;
  name: string;
  avatar: string;
}

/* 字母头像底色：按 login 哈希取色，同人同色 */
const TILE_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#f97316",
  "#14b8a6",
];

function tileColor(login: string) {
  let h = 0;
  for (let i = 0; i < login.length; i++) h = (h * 31 + login.charCodeAt(i)) >>> 0;
  return TILE_COLORS[h % TILE_COLORS.length];
}

/** 关注者头像墙 + 浏览次数（关注本站卡 / 关于页共用） */
export default function FollowerWall() {
  const { t } = useI18n();
  const [views, setViews] = useState<number | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [followers, setFollowers] = useState<FollowerPublic[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadFollowers = () => {
      fetch("/api/followers")
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            d: {
              count: number;
              followers: FollowerPublic[];
            } | null
          ) => {
            if (!cancelled && d) {
              setCount(d.count);
              setFollowers(d.followers);
            }
          }
        )
        .catch(() => {});
    };
    fetch("/api/site/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { totalViews: number } | null) => {
        if (!cancelled && d) setViews(d.totalViews);
      })
      .catch(() => {});
    loadFollowers();
    /* FollowButton toggle 后广播，头像墙同步刷新 */
    window.addEventListener("follow-changed", loadFollowers);
    return () => {
      cancelled = true;
      window.removeEventListener("follow-changed", loadFollowers);
    };
  }, []);

  return (
    <div>
      {/* 浏览次数 */}
      <div className="text-sm text-gray-500 dark:text-gray-400">
        {t("follow.viewCount")}
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
        {views === null ? "…" : views.toLocaleString()}
      </div>

      {/* 关注者头像墙 */}
      {followers !== null && (
        <div className="mt-5">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {t("follow.followersCount").replace(
              "{n}",
              String(count ?? followers.length)
            )}
          </div>
          <div className="mt-3 grid grid-cols-6 gap-2">
            {followers.map((f) => (
              <a
                key={f.login}
                href={`https://github.com/${f.login}`}
                target="_blank"
                rel="noopener noreferrer"
                title={f.name || f.login}
                className="block aspect-square rounded-lg overflow-hidden"
              >
                {f.avatar ? (
                  <Image
                    src={f.avatar}
                    alt={f.name || f.login}
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    className="w-full h-full flex items-center justify-center text-white text-sm font-semibold"
                    style={{ backgroundColor: tileColor(f.login) }}
                  >
                    {(f.name || f.login).slice(0, 1).toUpperCase()}
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
