import Link from "next/link";
import { getT } from "@/lib/i18n-server";
export const runtime = "edge";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("mgmt.dashboardTitle") };
}

/**
 * 创作者中心总览（入口落地页）：
 * 四大板块卡片 — 作品管理 / 發佈作品 / 作品分析 / 粉絲分析。
 * 鉴权与页头（标题/徽章/账号）由创作者中心 layout 统一处理。
 */
export default async function CreatorDashboard() {
  const t = await getT();

  const stats = [
    {
      label: t("mgmt.worksManage"),
      desc: t("mgmt.worksDesc"),
      href: "/mgmt-7f3a-9b2c/works",
      icon: "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z",
      accent: "from-blue-500 to-indigo-600",
    },
    {
      label: t("nav.publish"),
      desc: t("mgmt.publishDesc"),
      href: "/mgmt-7f3a-9b2c/publish",
      icon: "M12 4v16m8-8H4",
      accent: "from-emerald-500 to-teal-600",
    },
    {
      label: t("mgmt.analyticsTitle"),
      desc: t("mgmt.analyticsSubtitle"),
      href: "/mgmt-7f3a-9b2c/analytics",
      icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
      accent: "from-amber-500 to-orange-600",
    },
    {
      label: t("mgmt.fansTitle"),
      desc: t("mgmt.fansSubtitle"),
      href: "/mgmt-7f3a-9b2c/followers",
      icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
      accent: "from-pink-500 to-rose-600",
    },
    {
      label: t("mgmt.commentsTitle"),
      desc: t("mgmt.commentsDesc"),
      href: "/mgmt-7f3a-9b2c/comments",
      icon: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
      accent: "from-violet-500 to-purple-600",
    },
    {
      label: t("mgmt.securityTitle"),
      desc: t("mgmt.securityDesc"),
      href: "/mgmt-7f3a-9b2c/security",
      icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
      accent: "from-slate-500 to-gray-700",
    },
  ];

  return (
    <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
      {stats.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="group relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 p-6 sm:p-8 transition-all hover:shadow-xl hover:-translate-y-1 hover:border-transparent"
        >
          <div
            className={`absolute -right-20 -top-20 w-56 h-56 rounded-full bg-gradient-to-br ${item.accent} opacity-0 group-hover:opacity-10 transition-opacity`}
          />
          <div className="relative">
            <div
              className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${item.accent} text-white shadow-lg mb-4 sm:mb-5`}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={item.icon} />
              </svg>
            </div>
            <h3 className="text-lg sm:text-xl font-semibold mb-1.5 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-colors">
              {item.label}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 sm:mb-5">{item.desc}</p>
            <div className="inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:gap-2.5 transition-all">
              {t("mgmt.enter")}
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
