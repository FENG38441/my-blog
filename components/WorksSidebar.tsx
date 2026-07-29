"use client";

import type { CategoryNode } from "@/lib/data";
import { useI18n } from "@/components/LanguageProvider";

interface Props {
  tree: CategoryNode[];
  selectedCategory: string | null;
  selectedSub: string | null;
  onSelect: (category: string | null, sub: string | null) => void;
}

export default function WorksSidebar({
  tree,
  selectedCategory,
  selectedSub,
  onSelect,
}: Props) {
  const { t } = useI18n();
  return (
    <aside className="w-[240px] shrink-0">
      <div className="bg-white rounded-lg shadow p-5">
        <h3 className="font-semibold text-gray-900 mb-4">{t("sidebar.title")}</h3>
        <button
          onClick={() => onSelect(null, null)}
          className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
            selectedCategory === null
              ? "bg-primary text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          {t("sidebar.all")}
        </button>
        <div className="mt-2 space-y-1">
          {tree.map((node) => (
            <div key={node.name}>
              <div className="px-3 py-2 text-sm font-medium text-gray-900">
                {node.name}
              </div>
              <div className="pl-4 space-y-1">
                {node.subs.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => onSelect(node.name, sub)}
                    className={`w-full text-left px-3 py-1.5 rounded-md text-sm transition-colors ${
                      selectedCategory === node.name && selectedSub === sub
                        ? "bg-primary text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
