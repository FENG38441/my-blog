import { NextRequest, NextResponse } from "next/server";
import {
  createVisitorCookie,
  VISITOR_COOKIE,
  getOwnerUsernames,
  visitorMaxAgeSeconds,
  timingSafeEqual,
} from "@/lib/auth";
import { upsertOAuthUser } from "@/lib/account";
import { logAudit, detectLoginAnomaly, getReqMeta } from "@/lib/security";
import { sendLoginAlertMail } from "@/lib/mail";
import { getClientIp } from "@/lib/rate-limit";
export const runtime = "edge";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  // 读取 state Cookie
  const cookieHeader = req.headers.get("cookie") || "";
  const stateMatch = cookieHeader.match(
    /(?:^|; )oauth_state=([^;]+)/
  );
  const savedState = stateMatch ? decodeURIComponent(stateMatch[1]) : undefined;

  // 验证 state 防 CSRF（常量时间比较，防时序侧信道）
  if (!code || !state || !savedState || !timingSafeEqual(state, savedState)) {
    await logAudit(req, "oauth_login_failed", { detail: "gitee: bad_state" });
    return NextResponse.redirect(
      new URL(`/login?error=oauth_state`, req.url)
    );
  }

  const clientId = process.env.GITEE_CLIENT_ID;
  const clientSecret = process.env.GITEE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(`/login?error=gitee_not_configured`, req.url)
    );
  }

  // 优先使用显式配置的站点源（APP_ORIGIN）：token 交换的 redirect_uri 必须与授权时一致
  const redirectUri = `${process.env.APP_ORIGIN || req.nextUrl.origin}/api/auth/gitee/callback`;

  try {
    // 用 code 换取 access_token
    const tokenRes = await fetch("https://gitee.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
    };

    if (!tokenData.access_token) {
      console.error("Gitee token error:", tokenData.error);
      await logAudit(req, "oauth_login_failed", { detail: "gitee: token" });
      return NextResponse.redirect(
        new URL(`/login?error=oauth_token`, req.url)
      );
    }

    // 获取用户信息
    const userRes = await fetch("https://gitee.com/api/v5/user", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/json",
      },
    });

    const userData = (await userRes.json()) as {
      login?: string;
      name?: string;
      avatar_url?: string;
      email?: string;
    };

    if (!userData.login) {
      return NextResponse.redirect(
        new URL(`/login?error=oauth_user`, req.url)
      );
    }

    // 同步资料进 users 表（私信/联系人打通），失败不阻断登录
    await upsertOAuthUser(
      userData.login,
      userData.name || userData.login,
      userData.avatar_url || ""
    );

    // 创建访客 Cookie（携带昵称/头像/邮箱，供导航栏、资料页、私信与关注展示）
    const cookieValue = await createVisitorCookie({
      login: userData.login,
      provider: "gitee",
      name: userData.name || userData.login,
      avatar: userData.avatar_url || "",
      email: userData.email || "",
    });

    // 审计：OAuth 登录成功（含 IP / 国家 / 设备，用于异地登录记录）
    // 异常检测须在写入本次记录前执行，避免当前登录污染历史比对基准
    const anomaly = await detectLoginAnomaly(userData.login, getReqMeta(req));
    await logAudit(req, "oauth_login", { actor: userData.login, detail: "gitee", anomaly });

    // 正常登录不发邮件（避免骚扰）；仅异常登录（新设备/新地区/新IP）即时红色告警
    if (getOwnerUsernames().has(userData.login) && anomaly) {
      await sendLoginAlertMail({
        login: userData.login,
        provider: "gitee",
        ip: getClientIp(req),
        country: req.headers.get("cf-ipcountry") || undefined,
        userAgent: req.headers.get("user-agent") || undefined,
        anomaly,
      }).catch((e) => console.warn("[mail] 登录告警发送失败:", e));
    }

    const res = NextResponse.redirect(new URL("/", req.url));
    res.cookies.set(VISITOR_COOKIE, cookieValue, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      // 创作者 24h / 访客 7 天，与 Cookie 载荷内的 exp 保持一致
      maxAge: visitorMaxAgeSeconds(userData.login),
    });

    res.cookies.delete("oauth_state");

    return res;
  } catch (err) {
    console.error("Gitee OAuth callback error:", err);
    return NextResponse.redirect(
      new URL(`/login?error=oauth_fail`, req.url)
    );
  }
}
