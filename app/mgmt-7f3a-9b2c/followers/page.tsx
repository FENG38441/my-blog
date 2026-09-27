import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getSession, isOwner } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getFollowInfoAsync, getFollowersListAsync } from "@/lib/engagement";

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

  const [info, followers] = await Promise.all([
    getFollowInfoAsync(),
    getFollowersListAsync(500),
  ]);

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8 mx-[calc(50%_-_50vw)] px-[calc(12px_+_50vw_-_50%)] sm:px-[calc(16px_+_50vw_-_50%)]">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{t("mgmt.fansTitle")}</h1>
            <p className="text-sm text-gray-500 mt-1">{t("mgmt.fansSubtitle")}</p>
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
          <div className="bg-white rounded-lg shadow p-4 sm:p-5">
            <div className="text-xs sm:text-sm text-gray-500 mb-1">{t("mgmt.totalFans")}</div>
            <div className="text-2xl sm:text-3xl font-bold">{info.count}</div>
          </div>
        </div>

        {followers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">{t("mgmt.emptyFans")}</div>
        ) : (
          <>
            <h2 className="text-base font-semibold mb-3">{t("mgmt.latestFans")}</h2>
            <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {followers.map((f) => (
                <div
                  key={f.login}
                  className="bg-white rounded-lg shadow p-4 flex items-center gap-3"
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
                    <div className="text-xs text-gray-400 truncate">@{f.login}</div>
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
