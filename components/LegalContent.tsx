"use client";

import { useI18n } from "@/components/LanguageProvider";

interface SubDef {
  subKey: string;
  itemNums: number[];
}

interface SectionDef {
  key: string;
  itemCount?: number;
  subs?: SubDef[];
}

const TERMS_SECTIONS: SectionDef[] = [
  { key: "preamble" },
  { key: "service" },
  { key: "account", itemCount: 4 },
  { key: "conduct", itemCount: 6 },
  { key: "content" },
  { key: "copyright" },
  { key: "payment" },
  { key: "ban", itemCount: 3 },
  { key: "liability" },
  { key: "modify" },
  { key: "dispute" },
  { key: "contact" },
];

const PRIVACY_SECTIONS: SectionDef[] = [
  { key: "intro" },
  {
    key: "collect",
    subs: [
      { subKey: "sub1", itemNums: [1, 2] },
      { subKey: "sub2", itemNums: [3, 4, 5] },
      { subKey: "sub3", itemNums: [6, 7] },
    ],
  },
  { key: "use", itemCount: 5 },
  { key: "share" },
  { key: "cookie" },
  { key: "protect", itemCount: 4 },
  { key: "retention" },
  { key: "rights", itemCount: 4 },
  { key: "child" },
  { key: "change" },
  { key: "contact" },
];

export default function LegalContent({ kind }: { kind: "terms" | "privacy" }) {
  const { t } = useI18n();
  const prefix = kind === "terms" ? "legal.terms" : "legal.privacy";
  const sections = kind === "terms" ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <div className="space-y-6">
      {sections.map((s, i) => {
        const base = `${prefix}.sections.${s.key}`;
        return (
          <section key={s.key}>
            <h2 className="font-semibold text-gray-900 dark:text-gray-100 text-base">
              {i + 1}. {t(`${base}.title`)}
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              {t(`${base}.body`)}
            </p>
            {s.itemCount && (
              <ul className="mt-2 list-disc pl-5 text-sm text-gray-600 dark:text-gray-400 space-y-1">
                {Array.from({ length: s.itemCount }).map((_, j) => (
                  <li key={j}>{t(`${base}.item${j + 1}`)}</li>
                ))}
              </ul>
            )}
            {s.subs &&
              s.subs.map((sub) => (
                <div key={sub.subKey} className="mt-3">
                  <h3 className="font-medium text-gray-700 dark:text-gray-300 text-sm">
                    {t(`${base}.${sub.subKey}`)}
                  </h3>
                  <ul className="mt-1 list-disc pl-5 text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    {sub.itemNums.map((n) => (
                      <li key={n}>{t(`${base}.item${n}`)}</li>
                    ))}
                  </ul>
                </div>
              ))}
          </section>
        );
      })}
    </div>
  );
}
