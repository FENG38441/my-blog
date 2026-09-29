import type { Metadata } from "next";
import {
  ContactClient,
  FollowSection,
  ProductSection,
} from "@/components/HomeSections";
import RechargeService from "@/components/RechargeService";
import { getT } from "@/lib/i18n-server";
import { SITE_URL, SITE_NAME } from "@/lib/site";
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

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  author: {
    "@type": "Person",
    name: "Brion",
    url: SITE_URL,
  },
};

export default function AboutPage() {
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 顶行：左关注本站，右从想法到可用产品 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-2">
          <FollowSection />
        </div>
        <div className="lg:col-span-3">
          <ProductSection compact />
        </div>
      </div>

      {/* 第二行：左代充值，右留言 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-3">
          <RechargeService />
        </div>
        <div id="contact" className="lg:col-span-2">
          <ContactClient />
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}
