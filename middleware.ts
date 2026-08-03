import { NextRequest, NextResponse } from "next/server";
import { verifyVisitor, VISITOR_COOKIE, getOwnerUsernames } from "./lib/auth";

const ADMIN_ROUTES = ["/mgmt-7f3a-9b2c", "/api/admin", "/publish"];

// 主机名 → 规范化跳转（裸域→www）
const CANONICAL_HOST = "www.bfbrion.top";

export async function middleware(req: NextRequest) {
  const { pathname, protocol, host } = req.nextUrl;

  // 1) HTTP → HTTPS 强制跳转 + 裸域 → www 归一化（降低浏览器风险识别）
  const isLocal = host.startsWith("localhost") || host.startsWith("127.") || /^\d+\.\d+\.\d+\.\d+/.test(host);
  if (!isLocal) {
    const needsHostFix = host !== CANONICAL_HOST && !host.includes("localhost");
    const needsProtoFix = protocol === "http:";
    if (needsHostFix || needsProtoFix) {
      const url = req.nextUrl.clone();
      url.protocol = "https:";
      url.host = CANONICAL_HOST;
      return NextResponse.redirect(url, 308);
    }
  }

  const isAdminRoute = ADMIN_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );

  if (!isAdminRoute) {
    // 全站注入安全头（补充 next.config 之外的兜底逻辑）
    const res = NextResponse.next();
    if (!isLocal) {
      res.headers.set(
        "Strict-Transport-Security",
        "max-age=63072000; includeSubDomains; preload"
      );
      res.headers.set("X-Content-Type-Options", "nosniff");
      res.headers.set("X-Frame-Options", "SAMEORIGIN");
      res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    }
    return res;
  }

  const visitorCookie = req.cookies.get(VISITOR_COOKIE)?.value;
  const visitor = await verifyVisitor(visitorCookie);

  // 必须登录且用户名在白名单内（从环境变量读取）
  const isOwner = !!visitor && getOwnerUsernames().has(visitor.login);

  if (!isOwner) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    // Block page access: redirect to home
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // 全站走一次中间件（强制 HTTPS + 归一化 host）
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico|woff2?|ttf)$).*)",
  ],
};
