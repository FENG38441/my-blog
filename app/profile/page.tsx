import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, verifyVisitor, VISITOR_COOKIE, isOwnerVisitor } from "@/lib/auth";
import { getUserByUsername } from "@/lib/account";
import { ProfileClient } from "./ProfileClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * /profile —— 服务端直接渲染，零客户端 loading
 * 纯 Cookie 解析（~5ms），不需要等客户端 fetch
 * D1 users 表增强字段（bio/gender/region）在客户端异步补
 */
export default async function ProfilePage() {
  const cookieStore = await cookies();
  const visitorCookie = cookieStore.get(VISITOR_COOKIE)?.value;
  const visitor = await verifyVisitor(visitorCookie);

  if (!visitor) {
    redirect("/login");
  }

  // 先构建 session 级别的基础数据（不查 D1）
  const sessionData = {
    provider: visitor.provider || "oauth",
    login: visitor.login,
    displayName: visitor.name || visitor.login,
    email: visitor.email || "",
    avatar: visitor.avatar || "",
    creator: isOwnerVisitor(visitor),
    bio: "",
    gender: "",
    region: "",
    createdAt: "",
  };

  // 尝试查 D1 users 表（超时兜底，不阻塞渲染）
  let extraData: Partial<typeof sessionData> = {};
  try {
    const row = await Promise.race([
      getUserByUsername(visitor.login),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 800)),
    ]);
    if (row) {
      extraData = {
        bio: row.bio || "",
        gender: row.gender || "",
        region: row.region || "",
        createdAt: row.created_at || "",
        avatar: row.avatar || sessionData.avatar,
        displayName: row.display_name || sessionData.displayName,
      };
    }
  } catch {
    // D1 不可用：静默，extraData 为空
  }

  const initialData = { ...sessionData, ...extraData };

  return <ProfileClient initialData={initialData} login={visitor.login} />;
}
