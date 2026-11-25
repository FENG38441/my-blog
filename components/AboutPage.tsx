import Image from "next/image";
import Link from "next/link";
import { getT, getLocale } from "@/lib/i18n-server";
import { CONTACT_EMAIL } from "@/lib/site";
import { getVideosAsync, getArticles } from "@/lib/data";
import {
  getAllWorkStatsAsync,
  type WorkStats,
} from "@/lib/engagement";

/** 技术栈：按语言分组 */
const TECH_STACK: Record<string, string[]> = {
  zh: [
    "VPS",
    "住宅 IP",
    "指纹浏览器",
    "Next.js",
    "React",
    "TypeScript",
    "Node.js",
    "Cloudflare Workers",
    "Cloudflare D1",
    "Tailwind CSS",
    "Adobe Premiere Pro",
    "After Effects",
    "AI 应用开发",
  ],
  hk: [
    "VPS",
    "住宅 IP",
    "指紋瀏覽器",
    "Next.js",
    "React",
    "TypeScript",
    "Node.js",
    "Cloudflare Workers",
    "Cloudflare D1",
    "Tailwind CSS",
    "Adobe Premiere Pro",
    "After Effects",
    "AI 應用開發",
  ],
  en: [
    "VPS",
    "Residential IP",
    "Fingerprint browser",
    "Next.js",
    "React",
    "TypeScript",
    "Node.js",
    "Cloudflare Workers",
    "Cloudflare D1",
    "Tailwind CSS",
    "Adobe Premiere Pro",
    "After Effects",
    "AI app dev",
  ],
};

/** 「去留言」按钮文字（三语） */
const CTA_LABEL: Record<string, string> = {
  zh: "去留言 →",
  hk: "去留言 →",
  en: "Send a message →",
};

function formatCount(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + "w";
  if (n >= 1000) return (n / 1000).toFixed(1) + "k";
  return String(n);
}

export default async function AboutPage() {
  const t = await getT();
  const locale = await getLocale();
  const stack = TECH_STACK[locale] ?? TECH_STACK.zh;

  // 拉站点统计
  const [videos, articles, stats] = await Promise.all([
    getVideosAsync(),
    Promise.resolve(getArticles()),
    getAllWorkStatsAsync(),
  ]);
  const totalViews = (Object.values(stats) as WorkStats[]).reduce(
    (sum, s) => sum + s.views,
    0
  );
  const videoCount = videos.length;
  const articleCount = articles.length;
  const workCount = videoCount + articleCount;

  const services = [
    t("about.services.s1"),
    t("about.services.s2"),
    t("about.services.s3"),
    t("about.services.s4"),
    t("about.services.s5"),
    t("about.services.s6"),
    t("about.services.s7"),
    t("about.services.s8"),
    t("about.services.s9"),
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 关于我 */}
      <section
        id="about-me"
        aria-labelledby="about-me-title"
        className="rounded-lg border border-gray-200 bg-white shadow-sm p-6 sm:p-8 dark:border-gray-700 dark:bg-gray-800"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
          <Link href="/works" className="shrink-0 block group">
            <Image
              src="/logo-64.webp"
              alt="Brion"
              width={96}
              height={96}
              className="w-24 h-24 rounded-full border border-gray-200 transition-transform group-hover:scale-105 dark:border-gray-700"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              href="/login"
              className="inline-block group"
            >
              <h2
                id="about-me-title"
                className="text-xl font-bold text-gray-900 sm:text-2xl group-hover:text-primary transition-colors dark:text-gray-100"
              >
                {t("about.me.title")}
              </h2>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base dark:text-gray-400">
              {t("about.me.desc")}
            </p>
          </div>
        </div>
      </section>

      {/* 站点数据 */}
      <section
        id="about-stats"
        aria-labelledby="about-stats-title"
        className="rounded-lg border border-gray-200 bg-white shadow-sm p-6 sm:p-8 dark:border-gray-700 dark:bg-gray-800"
      >
        <h2
          id="about-stats-title"
          className="text-xl font-bold text-gray-900 sm:text-2xl dark:text-gray-100"
        >
          {t("about.stats.title")}
        </h2>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: t("about.stats.works"), value: workCount },
            { label: t("about.stats.videos"), value: videoCount },
            { label: t("about.stats.articles"), value: articleCount },
            { label: t("about.stats.views"), value: totalViews },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-md bg-gray-50 p-4 text-center dark:bg-gray-700/50"
            >
              <div className="text-2xl font-bold text-primary">
                {formatCount(s.value)}
              </div>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 技术栈 */}
      <section
        id="about-tech"
        aria-labelledby="about-tech-title"
        className="rounded-lg border border-gray-200 bg-white shadow-sm p-6 sm:p-8 dark:border-gray-700 dark:bg-gray-800"
      >
        <h2
          id="about-tech-title"
          className="text-xl font-bold text-gray-900 sm:text-2xl dark:text-gray-100"
        >
          {t("about.tech.title")}
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2 sm:gap-3">
          {stack.map((item) => (
            <li
              key={item}
              className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 dark:border-gray-600 dark:bg-gray-700/50 dark:text-gray-200"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* 我能帮你做什么 */}
      <section
        id="about-services"
        aria-labelledby="about-services-title"
        className="rounded-lg border border-gray-200 bg-white shadow-sm p-6 sm:p-8 dark:border-gray-700 dark:bg-gray-800"
      >
        <h2
          id="about-services-title"
          className="text-xl font-bold text-gray-900 sm:text-2xl dark:text-gray-100"
        >
          {t("about.services.title")}
        </h2>
        <ul className="mt-4 space-y-2.5">
          {services.map((s, i) => (
            <li
              key={i}
              className="flex items-start gap-3 text-sm text-gray-700 sm:text-base dark:text-gray-300"
            >
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ul>
      </section>

      {/* 联系我 */}
      <section
        id="about-contact"
        aria-labelledby="about-contact-title"
        className="rounded-lg border border-gray-200 bg-white shadow-sm p-6 sm:p-8 dark:border-gray-700 dark:bg-gray-800"
      >
        <h2
          id="about-contact-title"
          className="text-xl font-bold text-gray-900 sm:text-2xl dark:text-gray-100"
        >
          {t("about.contact.title")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base dark:text-gray-400">
          {t("about.contact.desc")}
        </p>

        {/* 邮箱 */}
        <div className="mt-5 flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t("about.contactMail")}：
          </span>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-sm text-primary hover:underline sm:text-base"
          >
            {CONTACT_EMAIL}
          </a>
        </div>

        {/* 去留言联系页 */}
        <div className="mt-6">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:opacity-90"
          >
            {CTA_LABEL[locale] ?? CTA_LABEL.zh}
          </Link>
        </div>
      </section>
    </div>
  );
}
