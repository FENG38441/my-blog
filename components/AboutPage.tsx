import Image from "next/image";
import Link from "next/link";
import { getT, getLocale } from "@/lib/i18n-server";
import { CONTACT_EMAIL } from "@/lib/site";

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

export default async function AboutPage() {
  const t = await getT();
  const locale = await getLocale();
  const stack = TECH_STACK[locale] ?? TECH_STACK.zh;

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
          <svg
            className="h-5 w-5 shrink-0 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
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

        {/* 私信聊天 */}
        <div className="mt-3 flex items-center gap-3">
          <svg
            className="h-5 w-5 shrink-0 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
            />
          </svg>
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t("about.contactDm")}：
          </span>
          <Link
            href="/messages"
            className="text-sm text-primary hover:underline sm:text-base"
          >
            {t("about.contactDm")}
          </Link>
        </div>

      </section>
    </div>
  );
}
