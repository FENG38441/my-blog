import type { Metadata } from "next";
import SiteIntro from "@/components/SiteIntro";
import { getT } from "@/lib/i18n-server";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    // absolute：避免再被根布局模板拼上 " | 精神小伙部落"
    title: { absolute: `${SITE_NAME} - ${t("site.titleSuffix")}` },
    description: t("site.desc"),
    alternates: {
      canonical: "/",
      types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
    },
  };
}

export default function HomePage() {
  return <SiteIntro />;
}
