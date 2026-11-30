"use client";

import { BrandIcon } from "./BrandIcon";

export function AuthorSocialButtons({
  bilibiliUrl,
  kuaishouUrl,
  bilibiliLabel,
  kuaishouLabel,
  moreLabel,
}: {
  bilibiliUrl: string;
  kuaishouUrl: string;
  bilibiliLabel: string;
  kuaishouLabel: string;
  moreLabel: string;
}) {
  return (
    <>
      <div className="mt-3 flex items-center gap-2">
        <a
          href={bilibiliUrl}
          target="_blank"
          rel="noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium px-2 py-1.5 rounded-md border border-gray-200 dark:border-[#3B3B3B] text-gray-600 dark:text-[#D4D4D4] hover:border-[#00A1D6] hover:text-[#00A1D6] transition-colors"
        >
          <BrandIcon name="SiBilibili" size={14} />
          {bilibiliLabel}
        </a>
        <a
          href={kuaishouUrl}
          target="_blank"
          rel="noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium px-2 py-1.5 rounded-md border border-gray-200 dark:border-[#3B3B3B] text-gray-600 dark:text-[#D4D4D4] hover:border-[#FF4906] hover:text-[#FF4906] transition-colors"
        >
          <BrandIcon name="SiKuaishou" size={14} />
          {kuaishouLabel}
        </a>
      </div>
      <p className="sr-only">{moreLabel}</p>
    </>
  );
}
