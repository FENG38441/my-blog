export const runtime = "edge";

export const dynamic = "force-dynamic";

import EngagementBar from "@/components/EngagementBar";
import VideoPlayer from "@/components/VideoPlayer";
import MdxContent from "@/components/MdxContent";

export default async function DbgPage({
  params,
}: {
  params: Promise<{ which: string }>;
}) {
  const { which } = await params;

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
