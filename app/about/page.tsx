import type { Metadata } from "next";
import AboutPage from "@/components/AboutPage";
import { getT } from "@/lib/i18n-server";
import { SITE_URL } from "@/lib/site";

export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("nav.about"),
    description: t("about.desc"),
    alternates: {
      canonical: "/about",
      types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
    },
  };
}

export default function AboutRoute() {
  return <AboutPage />;
}
