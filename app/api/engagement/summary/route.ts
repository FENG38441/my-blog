import { NextResponse } from "next/server";
import { getAllWorkStatsAsync } from "@/lib/engagement";
export const runtime = "edge";

export const dynamic = "force-dynamic";

/** 全站作品互动统计（卡片批量展示）：{ [workId]: { views, likes, comments } } */
export async function GET() {
  const stats = await getAllWorkStatsAsync();
  return NextResponse.json({ stats });
}
