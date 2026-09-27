import { NextResponse } from "next/server";
import { getVideosAsync, getArticles } from "@/lib/data";
import { getAllWorkStatsAsync, type WorkStats } from "@/lib/engagement";
export const runtime = "edge";

export const dynamic = "force-dynamic";

/** 站点统计：总浏览次数 + 已发布作品数（首页关注板块展示用） */
export async function GET() {
  const [videos, articles, stats] = await Promise.all([
    getVideosAsync(),
    Promise.resolve(getArticles()),
    getAllWorkStatsAsync(),
  ]);
  const totalViews = (Object.values(stats) as WorkStats[]).reduce(
    (sum, s) => sum + s.views,
    0
  );
  return NextResponse.json({
    totalViews,
    workCount: videos.length + articles.length,
  });
}
