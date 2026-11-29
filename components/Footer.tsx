"use client";

import { useEffect, useState } from "react";
import { BrandIcon } from "./BrandIcon";
import { useI18n } from "./LanguageProvider";

function formatCount(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + "w";
  if (n >= 1000) return (n / 1000).toFixed(1) + "k";
  return String(n);
}

export default function Footer() {
  const { t } = useI18n();
  const [totalViews, setTotalViews] = useState<number | null>(null);
  const [legalOpen, setLegalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/site/stats")
      .then((r) => r.json())
      .then((d: { totalViews?: number }) => {
        if (typeof d.totalViews === "number") setTotalViews(d.totalViews);
      })
      .catch(() => {});
  }, []);

  return (
    <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
      <div className="page-container py-6 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0">
        <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 text-center sm:text-left order-2 sm:order-1">
          <span>© 2026 精神小伙部落. All rights reserved.</span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5 text-lg sm:text-xl text-gray-600 dark:text-gray-400 order-1 sm:order-2 flex-wrap justify-center">
          <a
            href="https://github.com/Vvv1940905115"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.github")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiGithub" size={20} />
          </a>
          <a
            href="https://b23.tv/RVv3IM6"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.bilibili")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiBilibili" size={20} />
          </a>
          <a
            href="https://x.com/li26441"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.x")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiX" size={20} />
          </a>
          <a
            href="https://www.youtube.com/@%E7%B2%BE%E7%A5%9E%E5%B0%8F%E5%A5%A5"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.youtube")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiYoutube" size={20} />
          </a>
          <a
            href="https://www.kuaishou.com/profile/3xu5dpk5yyt3ska?source=NewReco"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.kuaishou")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiKuaishou" size={20} />
          </a>

          {/* 总浏览 — 放在法律左边 */}
          {totalViews !== null && (
            <span className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">
              {t("about.stats.views")} {formatCount(totalViews)}
            </span>
          )}

          {/* 法律条款与服务说明 */}
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => setLegalOpen(true)}
              className="cursor-pointer hover:text-primary transition-colors inline-flex items-center gap-0.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400"
            >
              {t("footer.aboutUs")}
              <span className="text-gray-400 text-[10px]">▾</span>
            </button>
            {legalOpen && (
              <>
                <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setLegalOpen(false)} />
                <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] sm:w-[600px] md:w-[720px] lg:w-[800px] z-50 rounded-lg border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800 max-h-[80vh] overflow-y-auto">
              <div className="p-4 border-b border-gray-100 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10 flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base sm:text-lg">{t("legal.title")}</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">{t("legal.lastUpdated")}: 2026-11-26</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLegalOpen(false)}
                  className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                  aria-label="关闭"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              </div>

              <div className="p-4 space-y-2 text-xs">
                {/* ===== 用户服务条款 ===== */}
                <div className="mt-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded font-bold text-gray-800 dark:text-gray-100">
                  {t("legal.terms.title")}
                </div>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.preamble.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.preamble.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.service.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.service.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.account.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.terms.sections.account.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.terms.sections.account.item1")}</li>
                      <li>{t("legal.terms.sections.account.item2")}</li>
                      <li>{t("legal.terms.sections.account.item3")}</li>
                      <li>{t("legal.terms.sections.account.item4")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.conduct.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.terms.sections.conduct.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.terms.sections.conduct.item1")}</li>
                      <li>{t("legal.terms.sections.conduct.item2")}</li>
                      <li>{t("legal.terms.sections.conduct.item3")}</li>
                      <li>{t("legal.terms.sections.conduct.item4")}</li>
                      <li>{t("legal.terms.sections.conduct.item5")}</li>
                      <li>{t("legal.terms.sections.conduct.item6")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.content.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.content.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.copyright.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.copyright.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.payment.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.payment.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.ban.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.terms.sections.ban.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.terms.sections.ban.item1")}</li>
                      <li>{t("legal.terms.sections.ban.item2")}</li>
                      <li>{t("legal.terms.sections.ban.item3")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.liability.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.liability.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.modify.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.modify.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.dispute.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.dispute.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.terms.sections.contact.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.terms.sections.contact.body")}</p>
                  </div>
                </details>

                {/* ===== 服务说明 ===== */}
                <div className="mt-4 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded font-bold text-gray-800 dark:text-gray-100">
                  {t("legal.service.title")}
                </div>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.overview.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.overview.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.what.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-2 dark:text-gray-400">
                    <p>{t("legal.service.sections.what.body")}</p>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <div key={i}>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">{t(`legal.service.sections.what.sub${i}`)}</p>
                        <p>{t(`legal.service.sections.what.desc${i}`)}</p>
                      </div>
                    ))}
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.scope.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.service.sections.scope.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.service.sections.scope.item1")}</li>
                      <li>{t("legal.service.sections.scope.item2")}</li>
                      <li>{t("legal.service.sections.scope.item3")}</li>
                      <li>{t("legal.service.sections.scope.item4")}</li>
                      <li>{t("legal.service.sections.scope.item5")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.process.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.process.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.deliver.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.deliver.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.fee.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.service.sections.fee.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.service.sections.fee.item1")}</li>
                      <li>{t("legal.service.sections.fee.item2")}</li>
                      <li>{t("legal.service.sections.fee.item3")}</li>
                      <li>{t("legal.service.sections.fee.item4")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.sla.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.sla.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.quote.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.quote.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.refund.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.refund.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.warranty.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.service.sections.warranty.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.service.sections.contact.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400 whitespace-pre-line">
                    <p>{t("legal.service.sections.contact.body")}</p>
                  </div>
                </details>

                {/* ===== 隐私政策 ===== */}
                <div className="mt-4 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded font-bold text-gray-800 dark:text-gray-100">
                  {t("legal.privacy.title")}
                </div>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.intro.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.intro.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.collect.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-2 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.collect.body")}</p>
                    <p className="font-semibold">{t("legal.privacy.sections.collect.sub1")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.privacy.sections.collect.item1")}</li>
                      <li>{t("legal.privacy.sections.collect.item2")}</li>
                    </ul>
                    <p className="font-semibold">{t("legal.privacy.sections.collect.sub2")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.privacy.sections.collect.item3")}</li>
                      <li>{t("legal.privacy.sections.collect.item4")}</li>
                      <li>{t("legal.privacy.sections.collect.item5")}</li>
                    </ul>
                    <p className="font-semibold">{t("legal.privacy.sections.collect.sub3")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.privacy.sections.collect.item6")}</li>
                      <li>{t("legal.privacy.sections.collect.item7")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.use.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.use.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.privacy.sections.use.item1")}</li>
                      <li>{t("legal.privacy.sections.use.item2")}</li>
                      <li>{t("legal.privacy.sections.use.item3")}</li>
                      <li>{t("legal.privacy.sections.use.item4")}</li>
                      <li>{t("legal.privacy.sections.use.item5")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.share.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.share.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.cookie.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.cookie.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.protect.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.protect.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.privacy.sections.protect.item1")}</li>
                      <li>{t("legal.privacy.sections.protect.item2")}</li>
                      <li>{t("legal.privacy.sections.protect.item3")}</li>
                      <li>{t("legal.privacy.sections.protect.item4")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.retention.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.retention.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.rights.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 space-y-1 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.rights.body")}</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>{t("legal.privacy.sections.rights.item1")}</li>
                      <li>{t("legal.privacy.sections.rights.item2")}</li>
                      <li>{t("legal.privacy.sections.rights.item3")}</li>
                      <li>{t("legal.privacy.sections.rights.item4")}</li>
                    </ul>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.child.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.child.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.change.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                    <p>{t("legal.privacy.sections.change.body")}</p>
                  </div>
                </details>

                <details className="group">
                  <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50 rounded">
                    <span>{t("legal.privacy.sections.contact.title")}</span>
                    <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-[12px] leading-relaxed text-gray-600 dark:text-gray-400 whitespace-pre-line">
                    <p>{t("legal.privacy.sections.contact.body")}</p>
                  </div>
                </details>
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
