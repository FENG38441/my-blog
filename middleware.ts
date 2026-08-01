import { NextRequest, NextResponse } from "next/server";
import { verifyCreator, SESSION_COOKIE } from "./lib/auth";

const ADMIN_ROUTES = ["/mgmt-7f3a-9b2c", "/api/admin"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminRoute = ADMIN_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );

  if (!isAdminRoute) return NextResponse.next();

  const sessionCookie = req.cookies.get(SESSION_COOKIE)?.value;

  if (!sessionCookie) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    // Block page access: redirect to home
    return NextResponse.redirect(new URL("/", req.url));
  }

  const valid = await verifyCreator(sessionCookie);
  if (!valid) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/mgmt-7f3a-9b2c/:path*", "/api/admin/:path*"],
};
