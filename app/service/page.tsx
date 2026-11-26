"use client";

import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

export default function ServicePage() {
  const { t } = useI18n();
  return (
    <main className="page-container py-10 sm:py-16 prose prose-gray dark:prose-invert max-w-none prose-headings:text-gray-900 dark:prose-headings:text-gray-100">
      <h1>{t("legal.service.title")}</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm">
        {t("legal.lastUpdated")}: 2026-11-26 · <Link href="/terms" className="text-primary hover:underline">{t("legal.terms.link")}</Link> · <Link href="/privacy" className="text-primary hover:underline">{t("legal.privacy.link")}</Link>
      </p>

      <h2>1. {t("legal.service.sections.overview.title")}</h2>
      <p>{t("legal.service.sections.overview.body")}</p>

      <h2>2. {t("legal.service.sections.what.title")}</h2>
      <p>{t("legal.service.sections.what.body")}</p>

      <h3>2.1 {t("legal.service.sections.what.sub1")}</h3>
      <p>{t("legal.service.sections.what.desc1")}</p>

      <h3>2.2 {t("legal.service.sections.what.sub2")}</h3>
      <p>{t("legal.service.sections.what.desc2")}</p>

      <h3>2.3 {t("legal.service.sections.what.sub3")}</h3>
      <p>{t("legal.service.sections.what.desc3")}</p>

      <h3>2.4 {t("legal.service.sections.what.sub4")}</h3>
      <p>{t("legal.service.sections.what.desc4")}</p>

      <h3>2.5 {t("legal.service.sections.what.sub5")}</h3>
      <p>{t("legal.service.sections.what.desc5")}</p>

      <h3>2.6 {t("legal.service.sections.what.sub6")}</h3>
      <p>{t("legal.service.sections.what.desc6")}</p>

      <h3>2.7 {t("legal.service.sections.what.sub7")}</h3>
      <p>{t("legal.service.sections.what.desc7")}</p>

      <h3>2.8 {t("legal.service.sections.what.sub8")}</h3>
      <p>{t("legal.service.sections.what.desc8")}</p>

      <h2>3. {t("legal.service.sections.scope.title")}</h2>
      <p>{t("legal.service.sections.scope.body")}</p>
      <ul>
        <li>{t("legal.service.sections.scope.item1")}</li>
        <li>{t("legal.service.sections.scope.item2")}</li>
        <li>{t("legal.service.sections.scope.item3")}</li>
        <li>{t("legal.service.sections.scope.item4")}</li>
        <li>{t("legal.service.sections.scope.item5")}</li>
      </ul>

      <h2>4. {t("legal.service.sections.process.title")}</h2>
      <p>{t("legal.service.sections.process.body")}</p>

      <h2>5. {t("legal.service.sections.deliver.title")}</h2>
      <p>{t("legal.service.sections.deliver.body")}</p>

      <h2>6. {t("legal.service.sections.fee.title")}</h2>
      <p>{t("legal.service.sections.fee.body")}</p>
      <ul>
        <li>{t("legal.service.sections.fee.item1")}</li>
        <li>{t("legal.service.sections.fee.item2")}</li>
        <li>{t("legal.service.sections.fee.item3")}</li>
        <li>{t("legal.service.sections.fee.item4")}</li>
      </ul>

      <h2>7. {t("legal.service.sections.sla.title")}</h2>
      <p>{t("legal.service.sections.sla.body")}</p>

      <h2>8. {t("legal.service.sections.quote.title")}</h2>
      <p>{t("legal.service.sections.quote.body")}</p>

      <h2>9. {t("legal.service.sections.refund.title")}</h2>
      <p>{t("legal.service.sections.refund.body")}</p>

      <h2>10. {t("legal.service.sections.warranty.title")}</h2>
      <p>{t("legal.service.sections.warranty.body")}</p>

      <h2>11. {t("legal.service.sections.contact.title")}</h2>
      <p>{t("legal.service.sections.contact.body")}</p>
    </main>
  );
}
