import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { updateUserProfile } from "@/lib/account";
import { profileSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const STORE = "profile_update_api";
const MAX = 30;
const WINDOW = 60;

/**
 * PATCH /api/me/profile —— 更新当前登录用户资料（昵称/简介/头像/性别/地区）
 * 任意登录用户可用，非仅站长。
 */
export async function PATCH(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(STORE, clientIp, MAX, WINDOW);
  if (!rateResult.allowed) {
    return NextResponse.json({ error: "操作过于频繁，请稍后再试" }, { status: 429 });
  }

  const session = await getSession(req);
  const v = session.visitor;
  if (!v) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join("；") },
      { status: 400 }
    );
  }

  await updateUserProfile(v.login, parsed.data);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
