// 代充值服务卡片：左侧视觉由 CSS/SVG 代码绘制（无烧录文字位图），文案全部来自三语字典
import type { ReactNode } from "react";
import { getT } from "@/lib/i18n-server";

// 手机外壳：深色边框 + 屏幕区域
function Phone({
  className,
  screenClassName,
  children,
}: {
  className?: string;
  screenClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-[1.3rem] border border-white/25 bg-[#0c1424] p-[3px] shadow-xl shadow-black/40 ${className ?? ""}`}
    >
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 rounded-[1.05rem] px-1 ${screenClassName ?? ""}`}
      >
        {children}
      </div>
    </div>
  );
}

// 以下三个徽标均使用官方品牌 SVG 的原始 path（viewBox 0 0 24 24），与官方图标一致

// Gemini 官方四色渐变徽标（蓝底 + 绿/红/黄官方渐变叠加）
const GEMINI_PATH =
  "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z";

function GeminiMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden>
      <defs>
        <linearGradient id="rs-gemini-g" x1="7" x2="11" y1="15.5" y2="12" gradientUnits="userSpaceOnUse">
          <stop stopColor="#08B962" />
          <stop offset="1" stopColor="#08B962" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rs-gemini-r" x1="8" x2="11.5" y1="5.5" y2="11" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F94543" />
          <stop offset="1" stopColor="#F94543" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rs-gemini-y" x1="3.5" x2="17.5" y1="13.5" y2="12" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FABC12" />
          <stop offset=".46" stopColor="#FABC12" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={GEMINI_PATH} fill="#3186FF" />
      <path d={GEMINI_PATH} fill="url(#rs-gemini-g)" />
      <path d={GEMINI_PATH} fill="url(#rs-gemini-r)" />
      <path d={GEMINI_PATH} fill="url(#rs-gemini-y)" />
    </svg>
  );
}

// OpenAI 官方六瓣结环徽标（浅色屏幕上用深色显示）
function OpenAIMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-11 w-11 sm:h-12 sm:w-12 text-slate-900" aria-hidden>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"
      />
    </svg>
  );
}

// Grok 官方斜切徽标（深色屏幕上用浅色显示）
function GrokMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9 sm:h-10 sm:w-10 text-slate-100" aria-hidden>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"
      />
    </svg>
  );
}

export default async function RechargeService() {
  const t = await getT();

  return (
    <section
      id="recharge"
      aria-labelledby="recharge-title"
      className="w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800"
    >
      {/* 文案 55% 在左、视觉 45% 在右（与互换前视觉占宽一致） */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,55%)_minmax(0,45%)]">
        {/* 文案在左：占满左栏宽度减少留白，要点用双列网格填充横向空间 */}
      <div className="flex flex-col justify-center p-5 sm:p-7 lg:p-10 xl:p-12">
        <div className="w-full">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary lg:text-sm">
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

          <p className="mt-3 text-xs text-gray-400 lg:mt-4 lg:text-sm dark:text-gray-500">
            {t("recharge.audience")}
          </p>

          <p className="mt-5 rounded-md bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-700 lg:px-4 lg:py-3 dark:bg-amber-900/20 dark:text-amber-300">
            {t("recharge.note")}
          </p>
        </div>
      </div>

      {/* 右侧视觉：纯 CSS/SVG 绘制，高度随左侧内容自动适应。
          移动端单列时用 order-first 保持视觉在上，lg 恢复 DOM 顺序（文案左、视觉右） */}
      <div className="relative order-first flex h-full min-h-[220px] items-center justify-center overflow-hidden p-6 sm:min-h-[260px] lg:order-none">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(120%_120%_at_25%_0%,#1a2c5e_0%,#0c1530_55%,#05080f_100%)]"
          />
          <div
            aria-hidden
            className="absolute -left-1/4 top-[-30%] h-[160%] w-1/2 rotate-[24deg] bg-gradient-to-b from-blue-600/60 via-cyan-400/20 to-transparent"
          />
          <div
            aria-hidden
            className="absolute bottom-[-35%] right-[-15%] h-[110%] w-2/5 -rotate-[20deg] bg-gradient-to-t from-slate-400/15 to-transparent"
          />
          <div
            aria-hidden
            className="absolute left-[12%] top-[18%] h-1.5 w-1.5 rounded-full bg-cyan-300/80 blur-[1px]"
          />
          <div
            aria-hidden
            className="absolute bottom-[22%] right-[18%] h-1 w-1 rounded-full bg-blue-300/70 blur-[1px]"
          />

          <div className="relative flex items-center justify-center">
            {/* Gemini */}
            <Phone
              className="z-0 -mr-4 h-36 w-[4.4rem] -rotate-12 translate-y-2 sm:-mr-6 sm:h-44 sm:w-[5.5rem] lg:h-48 lg:w-[5.8rem] xl:h-60 xl:w-[7.2rem] 2xl:h-64 2xl:w-[7.8rem]"
              screenClassName="bg-gradient-to-b from-[#141f38] to-[#0a1220]"
            >
              <GeminiMark />
              <span className="text-center text-[9px] font-medium leading-tight text-slate-200 sm:text-[10px]">
                Gemini
                <br />
                {t("recharge.topup")}
              </span>
            </Phone>
            {/* OpenAI */}
            <Phone
              className="z-10 h-44 w-[5.6rem] shadow-[0_0_45px_rgba(34,211,238,0.35)] ring-2 ring-cyan-300/80 sm:h-56 sm:w-[7rem] lg:h-60 lg:w-[7.5rem] xl:h-72 xl:w-[9rem] 2xl:h-80 2xl:w-[10rem]"
              screenClassName="bg-gradient-to-b from-white via-sky-100 to-sky-300"
            >
              <OpenAIMark />
              <span className="text-center text-[10px] font-semibold leading-tight text-slate-900 sm:text-xs">
                OpenAI
                <br />
                {t("recharge.topup")}
              </span>
            </Phone>
            {/* Grok */}
            <Phone
              className="z-0 -ml-4 h-36 w-[4.4rem] rotate-12 translate-y-2 sm:-ml-6 sm:h-44 sm:w-[5.5rem] lg:h-48 lg:w-[5.8rem] xl:h-60 xl:w-[7.2rem] 2xl:h-64 2xl:w-[7.8rem]"
              screenClassName="bg-gradient-to-b from-[#141f38] to-[#0a1220]"
            >
              <GrokMark />
              <span className="text-center text-[9px] font-medium leading-tight text-slate-200 sm:text-[10px]">
                Grok
                <br />
                {t("recharge.topup")}
              </span>
            </Phone>
          </div>
        </div>
      </div>
    </section>
  );
}
