import type { Metadata } from "next";
import Hero from "@/components/Hero";
import ContactClient from "@/components/ContactClient";
import FollowSection from "@/components/FollowSection";
import ProductSection from "@/components/ProductSection";
import RechargeService from "@/components/RechargeService";
import { SITE_URL, SITE_NAME } from "@/lib/site";
export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: {
      canonical: "/",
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

export default async function HomePage() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <Hero>
        {/* 桌面端：关注本站卡移入首屏，地球左手边（移动端 Hero 隐藏左侧栏） */}
        <div className="hidden md:block">
          <FollowSection />
        </div>
      </Hero>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-3">
          <ProductSection compact />
        </div>
        <div id="contact" className="lg:col-span-2">
          <ContactClient />
        </div>
      </div>

      {/* 移动端：首屏只显示全屏地球，关注本站卡保留在原位置 */}
      <div className="md:hidden">
        <FollowSection />
      </div>

      <RechargeService />

      {/* JSON-LD 放在最后：space-y-* 会给非首个子元素加 margin-top，
          若放在最前会把 Hero 挤成"非首个"，从而覆盖掉 .hero-globe 的负外边距 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}
