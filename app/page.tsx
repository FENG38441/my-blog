import type { Metadata } from "next";
import Hero from "@/components/Hero";
import ContactClient from "@/components/ContactClient";
import ProductSection from "@/components/ProductSection";
import RechargeService from "@/components/RechargeService";
import { getT } from "@/lib/i18n-server";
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
  const t = await getT();

  return (
    <div className="space-y-6 sm:space-y-8">
      <Hero
        title={t("home.heroTitle")}
        desc={t("home.heroDesc")}
        cta={t("home.viewWorks")}
        ctaHref="/works"
        avatar="https://picsum.photos/seed/avatar/200/200"
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-3">
          <ProductSection compact />
        </div>
        <div className="lg:col-span-2">
          <ContactClient />
        </div>
      </div>

      <RechargeService />

      {/* JSON-LD 放在最后：space-y-* 会给非首个子元素加 margin-top，
          若放在最前会把 Hero 挤成"非首个"，从而覆盖掉 .hero-globe 的负外边距 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
    </div>
  );
}
