export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession, isOwner, OWNER_UID } from "@/lib/auth";
import { getAllWorksAsync } from "@/lib/data";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: "无权限访问" }, { status: 403 });
  }

  const { status, type } = Object.fromEntries(req.nextUrl.searchParams.entries());
  const works = await getAllWorksAsync({ status, type });

  return NextResponse.json({
    owner_uid: OWNER_UID,
    works,
  });
}
