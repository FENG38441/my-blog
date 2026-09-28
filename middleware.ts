import { NextRequest, NextResponse } from "next/server";
import { verifyVisitor, VISITOR_COOKIE, getOwnerUsernames } from "./lib/auth";

/**
 * 写接口同源校验（CSRF 纵深防御，主防线仍是会话 Cookie 的 SameSite=Lax）：
 * - Origin 存在 → 必须等于请求自身源或配置的 APP_ORIGIN
 * - Origin 缺失但 Referer 存在 → 校验 Referer 的源
 * - 两者皆缺 → 放行（浏览器对写请求必带 Origin；缺失即非浏览器客户端，
 *   其无法携带他人站点的 Cookie，仍由会话鉴权兜底）
 * 不匹配返回 403 响应；通过返回 null。
 * 注意：本函数刻意零依赖地放在 middleware 内，避免把 lib/security → lib/db
 * 拉进 Edge 包（db.ts 的 eval("require") 过不了 Edge 静态检查）。
 */
function assertSameOrigin(req: NextRequest): Response | null {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;

  let source: string | null = req.headers.get("origin");
  if (!source) {
    const referer = req.headers.get("referer");
    if (referer) {
      try {
        source = new URL(referer).origin;
      } catch {
        source = null;
      }
    }
  }
  if (!source) return null;

  const allowed = new Set<string>([req.nextUrl.origin]);
  const appOrigin = process.env.APP_ORIGIN;
  if (appOrigin) allowed.add(appOrigin.replace(/\/+$/, ""));
  return allowed.has(source.replace(/\/+$/, ""))
    ? null
    : new Response(JSON.stringify({ error: "cross-origin request blocked" }), {
        status: 403,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
}

const ADMIN_ROUTES = ["/mgmt-7f3a-9b2c", "/api/admin", "/publish"];

function isDocumentRequest(req: NextRequest) {
  return (
    (req.method === "GET" || req.method === "HEAD") &&
    !!req.headers.get("accept")?.includes("text/html")
  );
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 写接口统一同源校验（CSRF 纵深防御，配合会话 Cookie 的 SameSite=Lax）
  if (
    pathname.startsWith("/api/") &&
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    req.method !== "OPTIONS"
  ) {
    const blocked = assertSameOrigin(req);
    if (blocked) return blocked;
  }

  const isAdminRoute = ADMIN_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );

  if (!isAdminRoute) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.next();
    }
    const response = NextResponse.next();
    if (!req.cookies.get("locale")) {
      const accept = req.headers.get("accept-language") || "";
      let locale = "zh";
      if (/^(zh-hk|zh-yue|yue)/i.test(accept)) locale = "hk";
      else if (/^en/i.test(accept)) locale = "en";
      response.cookies.set("locale", locale, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
      });
    }
    return response;
  }

  const visitorCookie = req.cookies.get(VISITOR_COOKIE)?.value;
  const visitor = await verifyVisitor(visitorCookie);

  // 仅白名单访客（GitHub/Gitee OAuth）可进入
  const isOwner = !!visitor && getOwnerUsernames().has(visitor.login);

  if (!isOwner) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    // Block page access: redirect to home
    return NextResponse.redirect(new URL("/", req.url));
  }

  const response = NextResponse.next();
  if (isDocumentRequest(req)) {
    response.headers.set("Cache-Control", "no-store, must-revalidate");
  }
  return response;
}

export const config = {
  matcher: [
    "/mgmt-7f3a-9b2c/:path*",
    "/api/admin/:path*",
    "/publish/:path*",
    "/api/:path*",
  ],
};
