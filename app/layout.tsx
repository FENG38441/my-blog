export const runtime = "edge";

import type { Metadata, Viewport } from "next";
import "highlight.js/styles/github.css";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProgressBar from "@/components/ProgressBar";
import { LanguageProvider } from "@/components/LanguageProvider";
import { getLocale, getT } from "@/lib/i18n-server";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  minimumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  const locale = getLocale();
  const canonical =
    locale === "hk"
      ? "https://www.bfbrion.top/hk"
      : locale === "en"
        ? "https://www.bfbrion.top/en"
        : "https://www.bfbrion.top/";
  return {
    title: {
      default: "MyBlog - prae 插件与视频教程",
      template: "%s | MyBlog",
    },
    description: t("site.desc"),
    metadataBase: new URL("https://www.bfbrion.top"),
    alternates: {
      canonical,
      languages: {
        "zh-CN": "https://www.bfbrion.top/",
        "zh-HK": "https://www.bfbrion.top/hk",
        "en-US": "https://www.bfbrion.top/en",
      },
    },
    applicationName: "MyBlog",
    authors: [{ name: "Brion", url: "https://www.bfbrion.top" }],
    creator: "Brion",
    publisher: "Brion",
    keywords: [
      "prae 插件",
      "PR 插件",
      "AE 脚本",
      "ComfyUI 插件",
      "剪辑教程",
      "PR 教程",
      "AE 教程",
      "开源插件",
      "Brion",
      "MyBlog",
    ],
    category: "technology",
    classification: "education",
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: "MyBlog - prae 插件与视频教程",
      description: t("site.desc"),
      siteName: "MyBlog",
      locale: locale === "hk" ? "zh_HK" : locale === "en" ? "en_US" : "zh_CN",
    },
    twitter: {
      card: "summary_large_image",
      title: "MyBlog - prae 插件与视频教程",
      description: t("site.desc"),
    },
    icons: {
      icon: [{ url: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
      shortcut: "/favicon.ico",
      apple: "/apple-touch-icon.png",
    },
    verification: {
      // 预留各搜索站长平台认领位置，有助于降低手机浏览器风险评分
      // google: "google-site-verification-code",
      // baidu: "baidu-site-verification-code",
      // other: { "360-site-verification": "xxx" },
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = getLocale();
  return (
    <html lang={locale === "en" ? "en" : locale === "hk" ? "zh-HK" : "zh-CN"}>
      <body className="bg-bg text-gray-800">
        <ProgressBar />
        <LanguageProvider>
          <Navbar />
          <main className="w-[1200px] mx-auto pt-24 pb-16 min-h-screen">
            {children}
          </main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
