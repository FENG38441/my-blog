import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, isOwner } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import CreatorTabs from "@/components/creator/CreatorTabs";
import IdleLogout from "@/components/IdleLogout";


/**
 * 创作者中心统一布局：
 * 1. OAuth 鉴权（未登录/非白名单 → 跳转登录）
 * 2. 后台二次验证（MFA / TOTP）已按需求移除，OAuth 白名单通过即可进入。
 * 3. 前端闲置 15 分钟自动登出（IdleLogout，仍保留）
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 mx-[calc(50%_-_50vw)] px-[calc(12px_+_50vw_-_50%)] sm:px-[calc(16px_+_50vw_-_50%)] py-6 sm:py-8">
      <IdleLogout />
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
          <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            @{session.visitor?.login || "unknown"}
            <span className="mx-1.5">·</span>
            {session.visitor?.provider === "gitee"
              ? "Gitee"
              : session.visitor?.provider === "email"
                ? "Email"
                : "-"}
          </div>
        </div>

        <CreatorTabs />

        <div className="mt-5 sm:mt-6">{children}</div>
      </div>
    </div>
  );
}
