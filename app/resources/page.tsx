export const runtime = "edge";

import type { Metadata } from "next";
import { getT, getLocale } from "@/lib/i18n-server";
import { getResourceGroups } from "@/lib/data";
import ResourceCard from "@/components/ResourceCard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return { title: t("resources.title"), description: t("resources.desc") };
}

interface ResourceSection {
  category: string;
  subCategories: {
    subCategory: string;
    items: {
      name: string;
      description: string;
      url: string;
      icon?: string;
    }[];
  }[];
}

export default function ResourcesPage() {
  const t = getT();
  const locale = getLocale();
  const groups = getResourceGroups(locale);

  const sections: ResourceSection[] = [];
  const categoryMap = new Map<string, ResourceSection>();

  for (const g of groups) {
    if (!categoryMap.has(g.category)) {
      categoryMap.set(g.category, { category: g.category, subCategories: [] });
    }
    const section = categoryMap.get(g.category)!;
    section.subCategories.push({
      subCategory: g.subCategory,
      items: g.items,
    });
  }

  for (const section of categoryMap.values()) {
    sections.push(section);
  }

  const categoryIcons: Record<string, Record<string, string>> = {
    zh: {
      "海外平台": "🌍",
      "国内平台": "🇨🇳",
    },
    hk: {
      "海外平台": "🌍",
      "國內平台": "🇨🇳",
    },
    en: {
      "Overseas Platforms": "🌍",
      "Domestic Platforms": "🇨🇳",
    },
  };

  const iconMap = categoryIcons[locale] ?? categoryIcons.zh;

  return (
    <div className="py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">
        {t("resources.title")}
      </h1>
      <p className="text-gray-500 mb-6 sm:mb-10 text-sm sm:text-base">
        {t("resources.desc")}
      </p>

      {sections.map((section) => (
        <section key={section.category} className="mb-10 sm:mb-14">
          <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6 pb-2 sm:pb-3 border-b border-gray-200">
            <span className="text-xl sm:text-2xl">
              {iconMap[section.category] || "📌"}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              {section.category}
            </h2>
          </div>

          {section.subCategories.map((sub) => (
            <div key={sub.subCategory} className="mb-6 sm:mb-8">
              <h3 className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4">
                {sub.subCategory}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {sub.items.map((item) => (
                  <ResourceCard
                    key={item.name}
                    name={item.name}
                    description={item.description}
                    url={item.url}
                    icon={item.icon}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
