import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "highlight.js/styles/github.css";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProgressBar from "@/components/ProgressBar";
import { LanguageProvider } from "@/components/LanguageProvider";
import { createT } from "@/lib/i18n";
import { SITE_URL, SITE_NAME } from "@/lib/site";

// 根布局必须保持完全静态（不读 cookies/headers）：
// /_not-found 无法继承 runtime 导出，若根布局动态化会导致其成为 Node 函数，
// next-on-pages 校验（要求全部 edge runtime）将失败。
// 语言与登录态均由客户端组件自行同步（cookie / /api/me）。

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#f8fafc",
};

export function generateMetadata(): Metadata {
  // 静态元数据（默认简中）：不读 cookies，保证根布局可静态渲染
  const t = createT("zh");
  return {
    metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
    // B站 CDN (i*.hdslb.com) 检查 Referer 会拒 localhost，no-referrer 让浏览器加载跨域图片不发 Referer
    referrer: "no-referrer" as any,
    title: {
      default: `${SITE_NAME} - ${t("site.titleSuffix")}`,
      template: `%s | ${SITE_NAME}`,
    },
    description: t("site.desc"),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "zh_CN",
      images: [{ url: "/logo.png", width: 256, height: 256, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary",
    },
    icons: {
      icon: "/icon.png",
      apple: "/apple-icon.png",
    },
    alternates: {
      ...(SITE_URL
        ? { types: { "application/rss+xml": `${SITE_URL}/feed.xml` } }
        : {}),
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const beaconToken = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {/* 主题初始化外链脚本：保持根布局静态渲染，且天然兼容 CSP nonce 策略。
            同步加载是有意为之：脚本必须在首帧绘制前执行以避免暗色模式闪白（anti-FOUC） */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body className="bg-bg text-gray-800 dark:bg-gray-950 dark:text-gray-200">
        <ProgressBar />
        <LanguageProvider>
          <Navbar />
          <main className="page-container pt-20 sm:pt-24 pb-12 sm:pb-16 min-h-screen">
            {children}
          </main>
          <Footer />
        </LanguageProvider>
        {beaconToken && (
          <Script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: beaconToken })}
            strategy="lazyOnload"
          />
        )}
      </body>
    </html>
  );
}
