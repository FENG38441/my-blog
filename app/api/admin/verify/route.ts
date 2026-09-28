import { NextRequest, NextResponse } from "next/server";
import { getSession, isOwner } from "@/lib/auth";
import { timingSafeEqualStr, verifyTotp } from "@/lib/totp";
import {
  ADMIN_COOKIE,
  clearLoginFailures,
  createAdminSession,
  getLoginLock,
  getReqMeta,
  hktDayLabel,
  logAudit,
  recordLoginFailure,
} from "@/lib/security";
export const runtime = "edge";

/**
 * 后台二次验证（MFA）门禁：
 * 创作者 OAuth 登录后，需再通过「独立密码 + TOTP 动态码」才能进入后台。
 * - 连续 5 次失败：IP 与用户名分别锁定到次日（HKT 零点）
 * - 成功：创建服务端会话（旧设备会话全部注销），写入 myblog_admin Cookie
 */
export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ code: "forbidden" }, { status: 403 });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  const totpSecret = process.env.TOTP_SECRET;
  // fail-closed：密钥未配置时拒绝验证，绝不静默放行
  if (!adminPassword || !totpSecret) {
    return NextResponse.json({ code: "not_configured" }, { status: 503 });
  }

  const meta = getReqMeta(req);
  const login = session.visitor?.login || "";

  // 登录失败限流：IP / 用户名分别检查
  const [ipLock, userLock] = await Promise.all([
    getLoginLock("ip", meta.ip),
    getLoginLock("user", login),
  ]);
  const now = Date.now();
  if (ipLock.lockedUntil > now || userLock.lockedUntil > now) {
    const lockedUntil = Math.max(ipLock.lockedUntil, userLock.lockedUntil);
    await logAudit(req, "admin_login_failed", { actor: login, detail: "locked" });
    return NextResponse.json(
      { code: "locked", lockedUntil, lockedUntilLabel: hktDayLabel(lockedUntil) },
      { status: 429 }
    );
  }

  let body: { password?: unknown; code?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "invalid" }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  const totpCode = typeof body.code === "string" ? body.code.trim() : "";

  const [passwordOk, totpOk] = await Promise.all([
    Promise.resolve(timingSafeEqualStr(password, adminPassword)),
    verifyTotp(totpCode, totpSecret),
  ]);

  if (!passwordOk || !totpOk) {
    // 双维度记录失败（各自累计，5 次分别触发锁定）
    await Promise.all([
      recordLoginFailure("ip", meta.ip),
      recordLoginFailure("user", login),
    ]);
    const afterIp = await getLoginLock("ip", meta.ip);
    const afterUser = await getLoginLock("user", login);
    const lockedUntil = Math.max(afterIp.lockedUntil, afterUser.lockedUntil);
    await logAudit(req, "admin_login_failed", {
      actor: login,
      detail: !passwordOk ? "bad_password" : "bad_totp",
    });

    if (lockedUntil > Date.now()) {
      return NextResponse.json(
        { code: "locked", lockedUntil, lockedUntilLabel: hktDayLabel(lockedUntil) },
        { status: 429 }
      );
    }
    const attemptsLeft = Math.max(
      0,
      Math.min(5 - afterIp.failCount, 5 - afterUser.failCount)
    );
    return NextResponse.json(
      { code: "invalid", attemptsLeft },
      { status: 401 }
    );
  }

  // 验证通过：清零失败计数 → 创建会话（注销全部旧会话）→ 审计 → 写 Cookie
  await Promise.all([
    clearLoginFailures("ip", meta.ip),
    clearLoginFailures("user", login),
  ]);
  const sid = await createAdminSession(login, meta);
  await logAudit(req, "admin_login", { actor: login });

  const res = NextResponse.json({ ok: true });
  // 浏览器级会话 Cookie（不设 maxAge：关闭浏览器即失效）；
  // 服务端另有 15 分钟闲置超时 + 12 小时硬上限，退出登录即销毁
  res.cookies.set(ADMIN_COOKIE, sid, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}
