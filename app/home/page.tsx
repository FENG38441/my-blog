export const runtime = "edge";
export const dynamic = "force-dynamic";

import Link from "next/link";
import VideoCard from "@/components/VideoCard";
import ArticleCard from "@/components/ArticleCard";
import Hero from "@/components/Hero";
import Reveal from "@/components/Reveal";
import ContactClient from "@/components/ContactClient";
import AboutContent from "@/components/AboutContent";
import { getUserWorksAsync, type WorkItem } from "@/lib/data";
import { getT } from "@/lib/i18n-server";

// 统一使用本地占位头像（避免依赖 picsum.photos 外链风控）
const LOCAL_AVATAR = "/images/avatar.svg";

export default async function HomePage() {
  const t = getT();
  const works = await getUserWorksAsync();
  const allWorks: WorkItem[] = [
    ...works.videos.map((v) => ({ ...v, type: "video" as const })),
    ...works.articles.map((a) => ({ ...a, type: "article" as const })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const latestWorks = allWorks.slice(0, 4);

  return (
    <div className="space-y-10">
      <Hero
        title={t("home.heroTitle")}
        desc={t("home.heroDesc")}
        cta={t("home.viewWorks")}
        ctaHref="/works"
        avatar={LOCAL_AVATAR}
      />

      <Reveal>
        <section>
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{t("home.latestWorks")}</h2>
            <Link href="/works" className="text-primary text-sm font-medium hover:underline">
              {t("home.viewAll")}
            </Link>
          </div>
          {latestWorks.length === 0 ? (
            <p className="text-gray-500 text-sm">{t("home.empty")}</p>
          ) : (
            <div className="grid grid-cols-3 gap-6">
              {latestWorks.map((w) =>
                w.type === "video" ? (
                  <VideoCard key={w.id} video={w} />
                ) : (
                  <ArticleCard key={(w as { slug: string }).slug} article={w} />
                )
              )}
            </div>
          )}
        </section>
      </Reveal>

      <Reveal delay={80}>
        <section>
          <ContactClient />
        </section>
      </Reveal>

      <Reveal delay={120}>
        <section>
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
            {t("nav.about")}
          </h2>
          <AboutContent />
        </section>
      </Reveal>
    </div>
  );
}
