export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession, isOwner, OWNER_UID } from "@/lib/auth";
import { updateUserWorkAsync, deleteUserWorkAsync } from "@/lib/data";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const allowedKeys = [
    "title", "description", "coverImage", "videoUrl", "duration",
    "content", "category", "subCategory", "date", "status", "tags",
  ];
  const partial: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (key in body) partial[key] = body[key];
  }

  // 强制设置 owner 为当前用户
  partial.owner = OWNER_UID;

  const ok = await updateUserWorkAsync(params.id, partial);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const ok = await deleteUserWorkAsync(params.id);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
