import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";
import { getSession, isOwner } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getFollowInfoAsync, getFollowersListAsync, getFollowerAnalyticsAsync } from "@/lib/engagement";
import { GrowthLineChart, HourlyBarChart } from "@/components/FollowerCharts";
export const runtime = "edge";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("mgmt.fansTitle") };
}

export default async function FansAnalyticsPage() {
  const t = await getT();
  const reqHeaders = await headers();
  const session = await getSession({ headers: reqHeaders } as Request);
  if (!isOwner(session)) {
    redirect("/login?from=/mgmt-7f3a-9b2c/followers");
  }

  const [info, followers, analytics] = await Promise.all([
    getFollowInfoAsync(),
    getFollowersListAsync(500),
    getFollowerAnalyticsAsync(),
  ]);

  const cards = [
    { label: t("mgmt.totalFans"), value: info.count },
    { label: "近 7 天新增", value: analytics.last7Days },
    { label: "近 30 天新增", value: analytics.last30Days },
  ];

  return (
    <div>
      <div className="max-w-5xl mx-auto">
        <div className="mb-5 sm:mb-6">
          <h1 className="text-xl sm:text-2xl font-bold">{t("mgmt.fansTitle")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 mt-1">{t("mgmt.fansSubtitle")}</p>
        </div>

        {/* 汇总卡片 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
          {cards.map((c) => (
            <div key={c.label} className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 sm:p-5">
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 mb-1">{c.label}</div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums">{c.value}</div>
            </div>
          ))}
        </div>

        {/* 图表区域 */}
        <div className="grid gap-4 sm:gap-6 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 sm:p-5">
            <h2 className="text-base font-semibold mb-3">粉丝增长趋势（近 30 天）</h2>
            <GrowthLineChart data={analytics.daily} />
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 sm:p-5">
            <h2 className="text-base font-semibold mb-3">关注时段分布（24 小时）</h2>
            <HourlyBarChart data={analytics.hourly} />
          </div>
        </div>

        {followers.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400 dark:text-gray-500">{t("mgmt.emptyFans")}</div>
        ) : (
          <>
            <h2 className="text-base font-semibold mb-3">{t("mgmt.latestFans")}</h2>
            <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {followers.map((f) => (
                <div
                  key={f.login}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 flex items-center gap-3"
                >
                  <Image
                    src={f.avatar}
                    alt={f.name || f.login}
                    width={44}
                    height={44}
                    unoptimized
                    className="rounded-full object-cover shrink-0 bg-gray-100"
                  />
                  <div className="min-w-0">
                    <div className="font-medium line-clamp-1">{f.name || f.login}</div>
                    <div className="text-xs text-gray-400 dark:text-gray-500 truncate">@{f.login}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
