"use client";

import { useState } from "react";
import { BrandIcon } from "./BrandIcon";

interface Props {
  qq: string;
  wechat: string;
  whatsappUrl: string;
  labels: {
    contact: string;
    qq: string;
    wechat: string;
    whatsapp: string;
    copied: string;
  };
}

/** 联系方式：QQ / 微信 / WhatsApp 三行 */
export function ContactRows({
  qq,
  wechat,
  whatsappUrl,
  labels,
}: Props) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      /* 剪贴板不可用就静默忽略 */
    }
  };

  const Row = ({
    iconName,
    hex,
    label,
    value,
    copyKey,
    href,
  }: {
    iconName: string;
    hex?: string;
    label: string;
    value: string;
    copyKey?: string;
    href?: string;
  }) => {
    const labelText = (
      <span className="inline-flex items-center gap-1.5 w-[72px] shrink-0">
        <span style={{ color: hex }} className="shrink-0">
          <BrandIcon name={iconName} size={13} />
        </span>
        <span className="text-[11px] text-gray-500 dark:text-[#ADADAD]">
          {label}
        </span>
      </span>
    );

    const content = (
      <>
        {labelText}
        <span
          className={`text-[12px] truncate ${
            copyKey && copiedKey === copyKey
              ? "text-green-600 dark:text-green-400"
              : "text-gray-800 dark:text-[#E5E5E5]"
          }`}
          title={copyKey && copiedKey === copyKey ? labels.copied : value}
        >
          {copyKey && copiedKey === copyKey ? labels.copied : value}
        </span>
      </>
    );

    if (href) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 py-1 rounded hover:bg-gray-50 dark:hover:bg-[#252525] transition-colors"
        >
          {content}
        </a>
      );
    }

    return (
      <button
        type="button"
        onClick={() => copyKey && copy(copyKey, value)}
        className="flex items-center gap-2 py-1 w-full text-left rounded hover:bg-gray-50 dark:hover:bg-[#252525] transition-colors"
        title={copyKey ? labels.copied : undefined}
      >
        {content}
      </button>
    );
  };

  return (
    <>
      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#303030]">
        <p className="text-[11px] font-medium text-gray-500 dark:text-[#ADADAD] mb-2">
          {labels.contact}
        </p>
        <Row
          iconName="SiQQ"
          hex="#12B7F5"
          label={labels.qq}
          value={qq}
          copyKey="qq"
        />
        <Row
          iconName="SiWechat"
          hex="#07C160"
          label={labels.wechat}
          value={wechat}
          copyKey="wechat"
        />
        <Row
          iconName="SiWhatsapp"
          hex="#25D366"
          label={labels.whatsapp}
          value={whatsappUrl.replace("https://wa.me/", "")}
          href={whatsappUrl}
        />
      </div>
    </>
  );
}
