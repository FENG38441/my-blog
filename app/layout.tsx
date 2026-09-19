import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { cookies } from "next/headers";
import "highlight.js/styles/github.css";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProgressBar from "@/components/ProgressBar";
import { LanguageProvider } from "@/components/LanguageProvider";
import { getLocale, getT } from "@/lib/i18n-server";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import {
  VISITOR_COOKIE,
  verifyVisitor,
  getOwnerUsernames,
  type VisitorProfile,
} from "@/lib/auth";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#f8fafc",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const locale = await getLocale();
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${SITE_NAME} - ${t("site.titleSuffix")}`,
      template: `%s | ${SITE_NAME}`,
    },
    description: t("site.desc"),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: locale === "en" ? "en_US" : locale === "hk" ? "zh_HK" : "zh_CN",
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
      types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
    },
  };
}

async function getServerSession(): Promise<{
  creator: boolean;
  visitor: VisitorProfile | null;
}> {
  try {
    const cookieStore = await cookies();
    const visitorToken = cookieStore.get(VISITOR_COOKIE)?.value;
    const visitor = await verifyVisitor(visitorToken);
    // 仅白名单访客（GitHub/Gitee OAuth）视为拥有者
    const isWhitelisted = !!visitor && getOwnerUsernames().has(visitor.login);
    return {
      creator: isWhitelisted,
      visitor,
    };
  } catch {
    return { creator: false, visitor: null };
  }
}

// 默认浅色；仅当用户手动切换过暗色时才启用
const antiFoucScript = `
(function(){
  if (localStorage.getItem('theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const session = await getServerSession();
  const beaconToken = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;

  return (
    <html
      lang={locale === "en" ? "en" : locale === "hk" ? "zh-HK" : "zh-CN"}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: antiFoucScript }} />
      </head>
      <body className="bg-bg text-gray-800 dark:bg-gray-950 dark:text-gray-200">
        <ProgressBar />
        <LanguageProvider initialLocale={locale}>
          <Navbar creator={session.creator} visitor={session.visitor} />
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
