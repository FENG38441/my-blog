export const runtime = "edge";

export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import EngagementBar from "@/components/EngagementBar";
import VideoPlayer from "@/components/VideoPlayer";
import MdxContent from "@/components/MdxContent";
import { VISITOR_COOKIE, verifyVisitor, getOwnerUsernames } from "@/lib/auth";

export default async function DbgPage({
  params,
}: {
  params: Promise<{ which: string }>;
}) {
  const { which } = await params;

  // 调试页仅限创作者访问，避免内部测试用例暴露给公网
  const visitor = await verifyVisitor(
    (await cookies()).get(VISITOR_COOKIE)?.value
  );
  if (!visitor || !getOwnerUsernames().has(visitor.login)) {
    notFound();
  }

  if (which === "engagement") {
    return <EngagementBar workId="u-ms9v7fzu" />;
  }
  if (which === "player") {
    return <VideoPlayer url="/r2/4ea05ecc-2685-4f7c-a5f9-6b598fc06b38.mp4" />;
  }
  if (which === "mdx") {
    return <MdxContent source={"# hi\n\n![x](/r2/a.jpg)\n\n- a\n- b"} />;
  }
  return <p>ok: {which}</p>;
}
