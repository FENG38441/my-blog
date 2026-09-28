import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { updateUserWorkAsync, deleteUserWorkAsync } from "@/lib/data";
import { logAudit, requireOwner } from "@/lib/security";
import { workPatchSchema } from "@/lib/validation";
export const runtime = "edge";

// 创作者更新作品（如设置/更换封面）——要求 OAuth 白名单创作者（后台二次验证已移除）
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession(req);
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可修改" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  // R-N2：字段值校验（类型/长度上限），未知键一律拒绝
  const parsed = workPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join("；") },
      { status: 400 }
    );
  }
  const partial = parsed.data;

  const ok = await updateUserWorkAsync(id, partial);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });

  await logAudit(req, "work_update", {
    actor: guard.login,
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
  const guard = requireOwner(session);
  if (!guard.ok) {
    return NextResponse.json({ error: "无权限：仅创作者可删除" }, { status: 403 });
  }

  const ok = await deleteUserWorkAsync(id);
  if (!ok) return NextResponse.json({ error: "作品不存在" }, { status: 404 });

  await logAudit(req, "work_delete", {
    actor: guard.login,
    target: id,
  });
  return NextResponse.json({ ok: true });
}
