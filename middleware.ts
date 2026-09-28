import { NextRequest, NextResponse } from "next/server";
import { verifyVisitor, VISITOR_COOKIE, getOwnerUsernames } from "./lib/auth";

const ADMIN_ROUTES = ["/mgmt-7f3a-9b2c", "/api/admin", "/publish"];
// 后台 MFA 二次验证页：仅要求 OAuth 登录（页面自身 + layout 再做 MFA 会话校验）
const VERIFY_ROUTE = "/admin-verify";

function isDocumentRequest(req: NextRequest) {
  return (
    (req.method === "GET" || req.method === "HEAD") &&
    !!req.headers.get("accept")?.includes("text/html")
  );
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminRoute =
    ADMIN_ROUTES.some((p) => pathname === p || pathname.startsWith(p + "/")) ||
    pathname === VERIFY_ROUTE;

  if (!isAdminRoute) {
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
    "/admin-verify",
  ],
};
