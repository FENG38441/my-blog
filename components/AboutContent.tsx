import Image from "next/image";
import { getT } from "@/lib/i18n-server";

export default async function AboutContent() {
  const t = await getT();
  return (
    <div className="max-w-3xl mx-auto text-center">
      <Image
        src="https://picsum.photos/seed/avatar/160/160"
        alt={t("about.contactMail")}
        width={160}
        height={160}
        className="rounded-full object-cover mx-auto"
      />
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-6">Brion</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{t("about.tagline")}</p>

      <p className="text-gray-600 dark:text-gray-400 mt-4 leading-relaxed">
        {t("about.desc")}
      </p>

      {/* 四大业务 */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{t("about.biz1Title")}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("about.biz1Desc")}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{t("about.biz2Title")}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("about.biz2Desc")}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{t("about.biz3Title")}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("about.biz3Desc")}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{t("about.biz4Title")}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("about.biz4Desc")}</p>
        </div>
      </div>

      {/* 联系方式 */}
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">{t("about.contactTitle")}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xl mx-auto mb-6 leading-relaxed">
          {t("about.contactDesc")}
        </p>
        <div className="mt-3 text-sm text-gray-600 dark:text-gray-400 space-y-1">
          <p>{t("about.email")}</p>
          <p>{t("about.qq")}</p>
        </div>
      </div>
    </div>
  );
}
