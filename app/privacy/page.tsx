"use client";

import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

export default function PrivacyPage() {
  const { t } = useI18n();
  return (
    <main className="page-container py-10 sm:py-16 prose prose-gray dark:prose-invert max-w-none prose-headings:text-gray-900 dark:prose-headings:text-gray-100">
      <h1>{t("legal.privacy.title")}</h1>
      <p className="text-gray-500 dark:text-gray-400 text-sm">
        {t("legal.lastUpdated")}: 2026-11-26 · <Link href="/terms" className="text-primary hover:underline">{t("legal.terms.link")}</Link> · <Link href="/service" className="text-primary hover:underline">{t("legal.service.link")}</Link>
      </p>

      <h2>1. {t("legal.privacy.sections.intro.title")}</h2>
      <p>{t("legal.privacy.sections.intro.body")}</p>

      <h2>2. {t("legal.privacy.sections.collect.title")}</h2>
      <p>{t("legal.privacy.sections.collect.body")}</p>

      <h3>2.1 {t("legal.privacy.sections.collect.sub1")}</h3>
      <ul>
        <li>{t("legal.privacy.sections.collect.item1")}</li>
        <li>{t("legal.privacy.sections.collect.item2")}</li>
      </ul>

      <h3>2.2 {t("legal.privacy.sections.collect.sub2")}</h3>
      <ul>
        <li>{t("legal.privacy.sections.collect.item3")}</li>
        <li>{t("legal.privacy.sections.collect.item4")}</li>
        <li>{t("legal.privacy.sections.collect.item5")}</li>
      </ul>

      <h3>2.3 {t("legal.privacy.sections.collect.sub3")}</h3>
      <ul>
        <li>{t("legal.privacy.sections.collect.item6")}</li>
        <li>{t("legal.privacy.sections.collect.item7")}</li>
      </ul>

      <h2>3. {t("legal.privacy.sections.use.title")}</h2>
      <p>{t("legal.privacy.sections.use.body")}</p>
      <ul>
        <li>{t("legal.privacy.sections.use.item1")}</li>
        <li>{t("legal.privacy.sections.use.item2")}</li>
        <li>{t("legal.privacy.sections.use.item3")}</li>
        <li>{t("legal.privacy.sections.use.item4")}</li>
        <li>{t("legal.privacy.sections.use.item5")}</li>
      </ul>

      <h2>4. {t("legal.privacy.sections.share.title")}</h2>
      <p>{t("legal.privacy.sections.share.body")}</p>

      <h2>5. {t("legal.privacy.sections.cookie.title")}</h2>
      <p>{t("legal.privacy.sections.cookie.body")}</p>

      <h2>6. {t("legal.privacy.sections.protect.title")}</h2>
      <p>{t("legal.privacy.sections.protect.body")}</p>
      <ul>
        <li>{t("legal.privacy.sections.protect.item1")}</li>
        <li>{t("legal.privacy.sections.protect.item2")}</li>
        <li>{t("legal.privacy.sections.protect.item3")}</li>
        <li>{t("legal.privacy.sections.protect.item4")}</li>
      </ul>

      <h2>7. {t("legal.privacy.sections.retention.title")}</h2>
      <p>{t("legal.privacy.sections.retention.body")}</p>

      <h2>8. {t("legal.privacy.sections.rights.title")}</h2>
      <p>{t("legal.privacy.sections.rights.body")}</p>
      <ul>
        <li>{t("legal.privacy.sections.rights.item1")}</li>
        <li>{t("legal.privacy.sections.rights.item2")}</li>
        <li>{t("legal.privacy.sections.rights.item3")}</li>
        <li>{t("legal.privacy.sections.rights.item4")}</li>
      </ul>

      <h2>9. {t("legal.privacy.sections.child.title")}</h2>
      <p>{t("legal.privacy.sections.child.body")}</p>

      <h2>10. {t("legal.privacy.sections.change.title")}</h2>
      <p>{t("legal.privacy.sections.change.body")}</p>

      <h2>11. {t("legal.privacy.sections.contact.title")}</h2>
      <p>{t("legal.privacy.sections.contact.body")}</p>
    </main>
  );
}
