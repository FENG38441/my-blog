import { NextRequest, NextResponse } from "next/server";
import { verifyVisitor, VISITOR_COOKIE, isOwnerVisitor } from "./lib/auth";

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

/** 每请求随机 nonce（base64），供 CSP script-src 使用 */
function randomNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

/**
 * 构建 CSP（SEC-001）：script-src 以每请求 nonce 取代 'unsafe-inline'。
 * Next.js 从请求头读到 CSP 后，会给自身渲染的脚本自动打 nonce；
 * 开发模式保留 'unsafe-eval'（HMR / React Refresh 需要）。
 */
/** 允许的 iframe 嵌入源白名单：B站播放器 + YouTube 系列域名 + Vimeo */
const ALLOWED_FRAME_HOSTS = [
  "https://player.bilibili.com",
  // 手机端 player.html 会把 UA 为移动设备的请求重定向到 www.bilibili.com 的 mbplayer.html，
  // 因此必须把 www.bilibili.com 也加入 frame-src 白名单，否则移动端 iframe 会被 CSP 拦截导致黑屏。
  "https://www.bilibili.com",
  "https://bilibili.com",
  "https://www.youtube.com",
  "https://youtube.com",
  "https://www.youtube-nocookie.com",
  "https://youtube-nocookie.com",
  "https://player.vimeo.com",
] as const;

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  const frameSrc = ["'self'", ...ALLOWED_FRAME_HOSTS].join(" ");
  const scriptSrc = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : `'self' 'nonce-${nonce}' https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com https://youtube-nocookie.com https://player.bilibili.com https://player.vimeo.com https://static.cloudflareinsights.com`;
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https: wss:",
    `frame-src ${frameSrc}`,
    "frame-ancestors 'none'",
    "media-src 'self' https: blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
    "block-all-mixed-content",
  ].join("; ");
}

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

  // SEC-001: 把 CSP（含 nonce）写入请求头供 Next SSR 自动给框架脚本打 nonce，
  // 同时附加到响应头交给浏览器执行
  const nonce = randomNonce();
  const csp = buildCsp(nonce);
  const nextWithCsp = () => {
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set("Content-Security-Policy", csp);
    return res;
  };

  const isAdminRoute = ADMIN_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );

  if (!isAdminRoute) {
    if (pathname.startsWith("/api/")) {
      return nextWithCsp();
    }
    const response = nextWithCsp();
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

  // 仅 OAuth 白名单访客可进入（邮箱注册账号即使用户名撞白名单也被拒绝）
  const isOwner = isOwnerVisitor(visitor);

  if (!isOwner) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
    // Block page access: redirect to home
    return NextResponse.redirect(new URL("/", req.url));
  }

  const response = nextWithCsp();
  if (isDocumentRequest(req)) {
    response.headers.set("Cache-Control", "no-store, must-revalidate");
  }
  return response;
}

export const config = {
  matcher: [
    // 全站页面与 API 走 middleware（CSP nonce + 写接口同源校验）；
    // 静态资源 / 媒体 / 订阅文件排除以减少开销
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|logo.png|logos/|globe/|robots.txt|sitemap.xml|feed.xml|r2/|.*\\.(?:png|jpe?g|gif|webp|svg|ico|css|js|map|woff2?|ttf|otf|mp4|webm|mp3|json)$).*)",
  ],
};
