import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { updateUserWorkAsync, deleteUserWorkAsync } from "@/lib/data";
import { logAudit, resolveAdminSession } from "@/lib/security";
export const runtime = "edge";

// 创作者更新作品（如设置/更换封面）——要求 OAuth 创作者 + MFA 会话
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(req);
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可修改", code: "mfa_required" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const partial: Record<string, unknown> = {};
  for (const key of ["title", "description", "coverImage", "videoUrl", "duration", "content", "category", "subCategory", "date"]) {
    if (key in body) partial[key] = body[key];
  }

  const ok = await updateUserWorkAsync(id, partial);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });

  await logAudit(req, "work_update", {
    actor: guard.adminSession.login,
    target: id,
    detail: Object.keys(partial).join(","),
  });
  return NextResponse.json({ ok: true });
}

// 创作者删除作品
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(req);
  const guard = await resolveAdminSession(req, session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可删除", code: "mfa_required" }, { status: 401 });
  }

  const ok = await deleteUserWorkAsync(id);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });

  await logAudit(req, "work_delete", {
    actor: guard.adminSession.login,
    target: id,
  });
  return NextResponse.json({ ok: true });
}
