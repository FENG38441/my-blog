import {
  ContactClient,
  FollowSection,
  ProductSection,
} from "@/components/HomeSections";
import RechargeService from "@/components/RechargeService";
import { SITE_URL, SITE_NAME } from "@/lib/site";

/**
 * 站点介绍页内容（首页 / 与 /about 共用）。
 * 抽成独立组件是为了让 / 成为真正的首页：根路径不再 307 跳转，
 * 从而拥有自己的标题与 canonical，避免搜索引擎把首页标题显示成「关于」。
 */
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

export default function SiteIntro() {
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
