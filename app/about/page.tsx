import type { Metadata } from "next";
import SiteIntro from "@/components/SiteIntro";
import { getT } from "@/lib/i18n-server";
import { SITE_URL } from "@/lib/site";

export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("nav.about"),
    description: t("site.desc"),
    // 内容与首页完全一致，canonical 指回根路径，
    // 让搜索引擎把这一页的权重归到 / 上（首页标题不再显示成「关于」）
    alternates: {
      canonical: "/",
      types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
    },
  };
}

export default function AboutPage() {
  return <SiteIntro />;
}
