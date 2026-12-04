import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { verifyVisitor, VISITOR_COOKIE } from "@/lib/auth";
import { resolvePublicProfile } from "@/lib/account";
import { getWorksByOwnerAsync } from "@/lib/data";
import { UserProfileClient } from "./UserProfileClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

type OwnerWork =
  | ({ type: "video" } & import("@/lib/data").Video)
  | ({ type: "article" } & import("@/lib/data").Article);

/**
 * /u/[username] 公共主页 —— Server Component 直接渲染
 * 零客户端 loading：数据全部在服务端 Promise.all 并行拿好
 * 支持 username 和 display_name（如「精神小伙」）两种查询
 */
export default async function UserPublicPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const decodedUsername = decodeURIComponent(username || "");

  // 并行拿 3 份数据：profile + works + viewer
  const cookieStore = await cookies();
  const visitorCookie = cookieStore.get(VISITOR_COOKIE)?.value;

  const [profile, worksRaw, visitor] = await Promise.all([
    resolvePublicProfile(decodedUsername),
    null as any, // works 依赖 profile.worksOwner，稍后单独拉
    verifyVisitor(visitorCookie),
  ]);

  if (!profile) {
    notFound();
  }

  // 拿到 profile 后再拉 works（需要 worksOwner）
  const worksList = await getWorksByOwnerAsync(profile.worksOwner);
  // WorkItem 已自带正确的 type（"video" / "article"），直接用即可
  const works: OwnerWork[] = (worksList || []).map((w: any) => ({
    ...w,
    type: w.type,
  }));

  const viewerLogin = visitor?.login;
  const viewerCreator = !!visitor;
  const isOwnerSelf =
    !!viewerLogin && viewerLogin.toLowerCase() === profile.login.toLowerCase();

  return (
    <UserProfileClient
      profile={profile}
      works={works}
      viewerLogin={viewerLogin}
      viewerCreator={viewerCreator}
      isOwnerSelf={isOwnerSelf}
      urlUsername={decodedUsername}
    />
  );
}
