"use client";

import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

export default function TermsPage() {
  const { t } = useI18n();
  return (
    <main className="page-container py-10 sm:py-16 prose prose-gray dark:prose-invert max-w-none prose-headings:text-gray-900 dark:prose-headings:text-gray-100">
      <h1>{t("legal.terms.title")}</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm">
        {t("legal.lastUpdated")}: 2026-11-26 · <Link href="/service" className="text-primary hover:underline">{t("legal.service.link")}</Link> · <Link href="/privacy" className="text-primary hover:underline">{t("legal.privacy.link")}</Link>
      </p>

      <h2>1. {t("legal.terms.sections.preamble.title")}</h2>
      <p>{t("legal.terms.sections.preamble.body")}</p>

      <h2>2. {t("legal.terms.sections.service.title")}</h2>
      <p>{t("legal.terms.sections.service.body")}</p>

      <h2>3. {t("legal.terms.sections.account.title")}</h2>
      <p>{t("legal.terms.sections.account.body")}</p>
      <ul>
        <li>{t("legal.terms.sections.account.item1")}</li>
        <li>{t("legal.terms.sections.account.item2")}</li>
        <li>{t("legal.terms.sections.account.item3")}</li>
        <li>{t("legal.terms.sections.account.item4")}</li>
      </ul>

      <h2>4. {t("legal.terms.sections.conduct.title")}</h2>
      <p>{t("legal.terms.sections.conduct.body")}</p>
      <ul>
        <li>{t("legal.terms.sections.conduct.item1")}</li>
        <li>{t("legal.terms.sections.conduct.item2")}</li>
        <li>{t("legal.terms.sections.conduct.item3")}</li>
        <li>{t("legal.terms.sections.conduct.item4")}</li>
        <li>{t("legal.terms.sections.conduct.item5")}</li>
        <li>{t("legal.terms.sections.conduct.item6")}</li>
      </ul>

      <h2>5. {t("legal.terms.sections.content.title")}</h2>
      <p>{t("legal.terms.sections.content.body")}</p>

      <h2>6. {t("legal.terms.sections.copyright.title")}</h2>
      <p>{t("legal.terms.sections.copyright.body")}</p>

      <h2>7. {t("legal.terms.sections.payment.title")}</h2>
      <p>{t("legal.terms.sections.payment.body")}</p>

      <h2>8. {t("legal.terms.sections.ban.title")}</h2>
      <p>{t("legal.terms.sections.ban.body")}</p>
      <ul>
        <li>{t("legal.terms.sections.ban.item1")}</li>
        <li>{t("legal.terms.sections.ban.item2")}</li>
        <li>{t("legal.terms.sections.ban.item3")}</li>
      </ul>

      <h2>9. {t("legal.terms.sections.liability.title")}</h2>
      <p>{t("legal.terms.sections.liability.body")}</p>

      <h2>10. {t("legal.terms.sections.modify.title")}</h2>
      <p>{t("legal.terms.sections.modify.body")}</p>

      <h2>11. {t("legal.terms.sections.dispute.title")}</h2>
      <p>{t("legal.terms.sections.dispute.body")}</p>

      <h2>12. {t("legal.terms.sections.contact.title")}</h2>
      <p>{t("legal.terms.sections.contact.body")}</p>
    </main>
  );
}
