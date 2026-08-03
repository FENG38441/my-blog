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
  viewportFit: "cover",
  themeColor: "#f8fafc",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return {
    title: {
      default: "MyBlog - prae 插件与视频教程",
      template: "%s | MyBlog",
    },
    description: t("site.desc"),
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
          <main className="w-full max-w-container mx-auto pt-20 sm:pt-24 pb-12 sm:pb-16 min-h-screen px-4 sm:px-6 lg:px-0">
            {children}
          </main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
