import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession, isOwner } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getUserWorksAsync } from "@/lib/data";
import { getAllWorkStatsAsync } from "@/lib/engagement";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("mgmt.analyticsTitle") };
}

export default async function WorksAnalyticsPage() {
  const t = await getT();
  const reqHeaders = await headers();
  const session = await getSession({ headers: reqHeaders } as Request);
  if (!isOwner(session)) {
    redirect("/login?from=/mgmt-7f3a-9b2c/analytics");
  }

  const [works, stats] = await Promise.all([
    getUserWorksAsync(),
    getAllWorkStatsAsync(),
  ]);

  const rows = [
    ...works.videos.map((v) => ({
      id: v.id,
      title: v.title,
      type: "video" as const,
      date: v.date,
      status: v.status ?? ("published" as const),
      stats: stats[v.id] ?? { views: 0, likes: 0, comments: 0 },
    })),
    ...works.articles.map((a) => ({
      id: a.id,
      title: a.title,
      type: "article" as const,
      date: a.date,
      status: a.status ?? ("published" as const),
      stats: stats[a.id] ?? { views: 0, likes: 0, comments: 0 },
    })),
  ].sort((a, b) => b.stats.views - a.stats.views || b.stats.likes - a.stats.likes);

  const totals = rows.reduce(
    (acc, r) => ({
      views: acc.views + r.stats.views,
      likes: acc.likes + r.stats.likes,
      comments: acc.comments + r.stats.comments,
    }),
    { views: 0, likes: 0, comments: 0 }
  );

  const cards = [
    { label: t("mgmt.totalWorks"), value: rows.length },
    { label: t("mgmt.colViews"), value: totals.views },
    { label: t("mgmt.colLikes"), value: totals.likes },
    { label: t("mgmt.colComments"), value: totals.comments },
  ];

  const statusLabel = (s: string) =>
    s === "draft" ? t("adminWorks.draft") : s === "unpublished" ? t("adminWorks.unpublished") : t("adminWorks.published");
  const statusColor = (s: string) =>
    s === "draft"
      ? "bg-yellow-100 text-yellow-800"
      : s === "unpublished"
        ? "bg-gray-100 text-gray-600"
        : "bg-green-100 text-green-800";

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8 mx-[calc(50%_-_50vw)] px-[calc(12px_+_50vw_-_50%)] sm:px-[calc(16px_+_50vw_-_50%)]">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{t("mgmt.analyticsTitle")}</h1>
            <p className="text-sm text-gray-500 mt-1">{t("mgmt.analyticsSubtitle")}</p>
          </div>
          <Link
            href="/mgmt-7f3a-9b2c"
            className="text-sm px-3 py-2 border rounded hover:bg-white min-h-[40px] inline-flex items-center shrink-0"
          >
            {t("mgmt.backDashboard")}
          </Link>
        </div>

        {/* 汇总卡片 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {cards.map((c) => (
            <div key={c.label} className="bg-white rounded-lg shadow p-4 sm:p-5">
              <div className="text-xs sm:text-sm text-gray-500 mb-1">{c.label}</div>
              <div className="text-2xl sm:text-3xl font-bold">{c.value}</div>
            </div>
          ))}
        </div>

        {rows.length === 0 ? (
          <div className="text-center py-12 text-gray-500">{t("mgmt.emptyWorks")}</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="px-4 py-3 font-medium">{t("mgmt.colWork")}</th>
                  <th className="px-4 py-3 font-medium">{t("mgmt.colType")}</th>
                  <th className="px-4 py-3 font-medium">{t("mgmt.colStatus")}</th>
                  <th className="px-4 py-3 font-medium text-right">{t("mgmt.colViews")}</th>
                  <th className="px-4 py-3 font-medium text-right">{t("mgmt.colLikes")}</th>
                  <th className="px-4 py-3 font-medium text-right">{t("mgmt.colComments")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium line-clamp-1 max-w-[280px]">{r.title}</div>
                      <div className="text-xs text-gray-400">{r.date}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {r.type === "video" ? t("adminWorks.video") : t("adminWorks.article")}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${statusColor(r.status)}`}>
                        {statusLabel(r.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.stats.views}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.stats.likes}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.stats.comments}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
