"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

/**
 * 创作者登录后的管理入口：关于页关注按钮右侧显示「作品管理 / 发布」。
 * 未登录不渲染（服务端组件里无法判断登录态，这里客户端拉 /api/me）。
 */
export default function CreatorLinks() {
  const { t } = useI18n();
  const [creator, setCreator] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { creator?: boolean } | null) => setCreator(!!d?.creator))
      .catch(() => {});
  }, []);

  if (!creator) return null;

  return (
    <>
      <Link
        href="/mgmt-7f3a-9b2c/works"
        className="inline-flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:border-primary hover:text-primary transition-colors"
      >
        {t("about.manageWorks")}
      </Link>
      <Link
        href="/publish"
        className="inline-flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:border-primary hover:text-primary transition-colors"
      >
        {t("nav.publish")}
      </Link>
      <Link
        href="/mgmt-7f3a-9b2c/analytics"
        className="inline-flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:border-primary hover:text-primary transition-colors"
      >
        {t("about.worksAnalytics")}
      </Link>
      <Link
        href="/mgmt-7f3a-9b2c/followers"
        className="inline-flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:border-primary hover:text-primary transition-colors"
      >
        {t("about.fansAnalytics")}
      </Link>
    </>
  );
}
