import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listAuditAsync, requireOwner } from "@/lib/security";
export const runtime = "edge";
export const dynamic = "force-dynamic";

/** 安全中心：读取后台操作审计日志（登录记录 / 增删改操作） */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限访问" }, { status: 403 });
  }

  const limit = Number(req.nextUrl.searchParams.get("limit") || "100");
  const records = await listAuditAsync(Number.isFinite(limit) ? limit : 100);

  return NextResponse.json({ records });
}
