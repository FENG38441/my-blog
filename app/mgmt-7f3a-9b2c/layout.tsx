import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, isOwner } from "@/lib/auth";
import {
  ADMIN_COOKIE,
  destroyAdminSession,
  getAdminSession,
  getCookieValue,
} from "@/lib/security";
import { getT } from "@/lib/i18n-server";
import CreatorTabs from "@/components/creator/CreatorTabs";
import IdleLogout from "@/components/IdleLogout";


/**
 * 创作者中心统一布局：
 * 1. OAuth 鉴权（未登录/非白名单 → 跳转登录）
 * 2. MFA 二次验证门禁（未通过后台验证 → 跳转 /admin-verify）
 * 3. 服务端会话闲置校验（15 分钟无操作 → 会话已销毁，重定向到验证页）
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

  // 后台 MFA 门禁：无效/过期/闲置超时的会话 → 重新完成密码 + TOTP 验证
  const sid = getCookieValue(reqHeaders.get("cookie"), ADMIN_COOKIE);
  const adminSession = await getAdminSession(sid);
  if (!adminSession) {
    redirect("/admin-verify?from=/mgmt-7f3a-9b2c");
  }

  return (
    <div className="min-h-screen bg-gray-50 mx-[calc(50%_-_50vw)] px-[calc(12px_+_50vw_-_50%)] sm:px-[calc(16px_+_50vw_-_50%)] py-6 sm:py-8">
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
