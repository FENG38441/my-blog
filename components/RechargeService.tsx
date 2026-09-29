// 代充值服务卡片：纯文案卡片，文案全部来自三语字典
import { getT } from "@/lib/i18n-server";

export default async function RechargeService() {
  const t = await getT();

  return (
    <section
      id="recharge"
      aria-labelledby="recharge-title"
      className="w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800"
    >
      <div className="p-5 sm:p-7 lg:p-10 xl:p-12">
        <div className="w-full">
          <p className="rounded-md bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-700 lg:px-4 lg:py-3 dark:bg-amber-900/20 dark:text-amber-300">
            {t("recharge.note")}
          </p>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-primary lg:mt-5 lg:text-sm">
            {t("recharge.eyebrow")}
          </p>
          <h2
            id="recharge-title"
            className="mt-2 text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl lg:text-3xl"
          >
            {t("recharge.title")}
          </h2>

          <div className="mt-4 flex flex-wrap gap-2 lg:mt-5">
            {(
              [
                "recharge.badge1",
                "recharge.badge2",
                "recharge.badge3",
                "recharge.badge4",
              ] as const
            ).map((key) => (
              <span
                key={key}
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700 lg:px-4 lg:py-1.5 lg:text-sm dark:border-gray-600 dark:bg-gray-700/40 dark:text-gray-200"
              >
                {t(key)}
              </span>
            ))}
          </div>

          {/* 核心卖点：带对勾的要点，双列网格填满横向空间 */}
          <ul className="mt-4 grid gap-x-6 gap-y-2.5 text-sm leading-relaxed text-gray-600 sm:grid-cols-2 lg:mt-5 lg:gap-x-8 lg:gap-y-3 lg:text-base dark:text-gray-400">
            {(
              [
                "recharge.point1",
                "recharge.point2",
                "recharge.point3",
                "recharge.point4",
              ] as const
            ).map((key) => (
              <li key={key} className="flex items-start gap-2.5">
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden
                  className="mt-1 h-4 w-4 shrink-0 text-primary lg:mt-1.5 lg:h-5 lg:w-5"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs text-gray-500 lg:mt-4 lg:text-sm dark:text-gray-400">
            {t("recharge.audience")}
          </p>
        </div>
      </div>
    </section>
  );
}
