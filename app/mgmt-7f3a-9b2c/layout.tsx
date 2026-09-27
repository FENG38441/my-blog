import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, isOwner } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import CreatorTabs from "@/components/creator/CreatorTabs";


/**
 * 创作者中心统一布局：
 * 服务端统一鉴权（未登录/非白名单 → 跳转登录），
 * 顶部为标题 + 白名单徽章 + 账号信息，下方为四大板块 Tab
 * （作品管理 / 發佈作品 / 作品分析 / 粉絲分析）。
 */
export default async function CreatorCenterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getT();
  const reqHeaders = await headers();
  const session = await getSession({ headers: reqHeaders } as Request);
  if (!isOwner(session)) {
    redirect("/login?from=/mgmt-7f3a-9b2c");
  }

  return (
    <div className="min-h-screen bg-gray-50 mx-[calc(50%_-_50vw)] px-[calc(12px_+_50vw_-_50%)] sm:px-[calc(16px_+_50vw_-_50%)] py-6 sm:py-8">
      <div className="max-w-5xl mx-auto">
        {/* 头部：标题 + 徽章 + 账号信息 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold">{t("mgmt.dashboardTitle")}</h1>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {t("mgmt.whitelisted")}
            </span>
          </div>
          <div className="text-xs sm:text-sm text-gray-500">
            @{session.visitor?.login || "unknown"}
            <span className="mx-1.5">·</span>
            {session.visitor?.provider === "github"
              ? "GitHub"
              : session.visitor?.provider === "gitee"
                ? "Gitee"
                : "-"}
          </div>
        </div>

        <CreatorTabs />

        <div className="mt-5 sm:mt-6">{children}</div>
      </div>
    </div>
  );
}
