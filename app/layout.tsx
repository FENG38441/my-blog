export const runtime = "edge";

import type { Metadata } from "next";
import "highlight.js/styles/github.css";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProgressBar from "@/components/ProgressBar";
import { LanguageProvider } from "@/components/LanguageProvider";
import { MotionProvider } from "@/components/MotionProvider";
import { getLocale, getT } from "@/lib/i18n-server";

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
    <html lang={locale === "en" ? "en" : locale === "hk" ? "zh-HK" : "zh-CN"} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var d = localStorage.getItem('theme');
                  if (d === 'dark' || (!d && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-bg dark:bg-gray-950 text-gray-800 dark:text-gray-200 transition-colors">
        <ProgressBar />
        <LanguageProvider>
          <MotionProvider>
            <Navbar />
            <main className="w-[1200px] mx-auto pt-24 pb-16 min-h-screen">
              {children}
            </main>
            <Footer />
          </MotionProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
