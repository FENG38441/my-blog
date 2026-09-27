import { NextResponse } from "next/server";
import { getLatestCommentsAsync } from "@/lib/engagement";
export const runtime = "edge";

export const dynamic = "force-dynamic";

/** 全站最新评论（带作品信息，供首页展示） */
export async function GET() {
  const comments = await getLatestCommentsAsync(5);
  return NextResponse.json({ comments });
}
