"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/LanguageProvider";
import { BrandIcon } from "@/components/BrandIcon";

interface Props {
  path: string; // 详情页路径，如 /videos/xxx
  title?: string;
}

const HINT_MAP: Record<string, string> = {
  copy: "copy.copied",
};

function ShareIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="text-gray-500 dark:text-gray-400"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

/** 卡片分享菜单：获取链接 + 多平台分享；外层通常是卡片 Link，需阻止点击冒泡 */
export default function ShareMenu({ path, title = "" }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ right: number; bottom: number } | null>(null);
  const [hint, setHint] = useState("");
  const btnRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  /* 点击菜单外部关闭（capture 拦截，避免关闭动作触发外层卡片跳转） */
  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    const close = () => setOpen(false);
    document.addEventListener("click", onDocClick, true);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("click", onDocClick, true);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(""), 2000);
    return () => clearTimeout(timer);
  }, [hint]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      setPos({
        right: Math.max(8, window.innerWidth - rect.right),
        bottom: window.innerHeight - rect.top + 8,
      });
    }
    setHint("");
    setOpen(true);
  }

  function copyLink(): Promise<boolean> {
    return navigator.clipboard
      .writeText(`${window.location.origin}${path}`)
      .then(() => true)
      .catch(() => false);
  }

  function handle(key: string) {
    const url = encodeURIComponent(`${window.location.origin}${path}`);
    const text = encodeURIComponent(title);
    switch (key) {
      case "x":
        window.open(
          `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
          "_blank",
          "noopener,noreferrer"
        );
        setOpen(false);
        break;
      case "facebook":
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${url}`,
          "_blank",
          "noopener,noreferrer"
        );
        setOpen(false);
        break;
      case "telegram":
        window.open(
          `https://t.me/share/url?url=${url}&text=${text}`,
          "_blank",
          "noopener,noreferrer"
        );
        setOpen(false);
        break;
      case "whatsapp":
        window.open(
          `https://wa.me/?text=${text ? `${text}%20` : ""}${url}`,
          "_blank",
          "noopener,noreferrer"
        );
        setOpen(false);
        break;
      default: {
        /* 获取链接：复制 + 提示 */
        copyLink().then(() => setHint(key));
        break;
      }
    }
  }

  const items = [
    { key: "copy", label: t("share.copyLink"), brand: "" },
    { key: "telegram", label: "Telegram", brand: "SiTelegram" },
    { key: "x", label: t("share.x"), brand: "SiX" },
    { key: "facebook", label: "Facebook", brand: "SiFacebook" },
    { key: "whatsapp", label: "WhatsApp", brand: "SiWhatsapp" },
  ];

  return (
    <div
      ref={rootRef}
      className="relative"
      onClick={(e) => {
        /* 阻止外层卡片 Link：stopPropagation 防冒泡，preventDefault 防 <a> 默认导航 */
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        ref={btnRef}
        type="button"
        aria-label={t("share.title")}
        title={t("share.title")}
        onClick={toggleMenu}
        className="p-1 rounded text-gray-400 dark:text-gray-500 hover:text-primary transition-colors"
      >
        <ShareIcon />
      </button>
      {open && pos && (
        <div
          className="fixed z-50 w-48 rounded-lg border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg py-1 max-h-[60vh] overflow-y-auto"
          style={{ right: pos.right, bottom: pos.bottom }}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handle(item.key)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
            >
              {item.brand ? (
                <BrandIcon name={item.brand} size={16} />
              ) : (
                <LinkIcon />
              )}
              <span className="truncate">
                {hint === item.key ? t(HINT_MAP[item.key]) : item.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
