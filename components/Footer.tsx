"use client";

import {
  YOUTUBE_SUBSCRIBE_URL,
  KUAISHOU_HOME_URL,
  BILIBILI_HOME_URL,
  X_HOME_URL,
  INSTAGRAM_HOME_URL,
  TIKTOK_HOME_URL,
  XIAOHONGSHU_HOME_URL,
  THREADS_HOME_URL,
} from "@/lib/site";

const SOCIALS = [
  { href: XIAOHONGSHU_HOME_URL, name: "小红书", icon: "/icons/social/xiaohongshu.png" },
  { href: KUAISHOU_HOME_URL, name: "快手", icon: "/icons/social/kuaishou.png" },
  { href: BILIBILI_HOME_URL, name: "Bilibili", icon: "/icons/social/bilibili.png" },
  { href: YOUTUBE_SUBSCRIBE_URL, name: "YouTube", icon: "/icons/social/youtube.png" },
  { href: TIKTOK_HOME_URL, name: "TikTok", icon: "/icons/social/tiktok.jpg" },
  { href: INSTAGRAM_HOME_URL, name: "Instagram", icon: "/icons/social/instagram.png" },
  { href: THREADS_HOME_URL, name: "Threads", icon: "/icons/social/threads.png" },
  { href: X_HOME_URL, name: "X", icon: "/icons/social/x.png" },
];

// 客户端组件：根布局必须保持完全静态（/_not-found 无法继承 edge runtime），
// 不能在布局树中使用依赖 cookies 的服务端 i18n
export default function Footer() {
  return (
    <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
      <div className="page-container py-6 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0">
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 text-center sm:text-left order-2 sm:order-1">
          © 2026 精神小伙部落. All rights reserved.
        </p>
        <div className="flex items-center gap-2.5 sm:gap-3 order-1 sm:order-2 flex-wrap justify-center">
          {SOCIALS.map((item) => (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              aria-label={item.name}
              title={item.name}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full overflow-hidden hover:opacity-85 transition-opacity"
            >
              <img src={item.icon} alt={item.name} className="w-full h-full object-cover" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
