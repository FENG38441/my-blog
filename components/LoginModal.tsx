"use client";

import { useI18n } from "@/components/LanguageProvider";
import Link from "next/link";

interface Props {
  open: boolean;
  onClose: () => void;
  onLogin: () => void;
}

export default function LoginModal({ open, onClose }: Props) {
  const { t } = useI18n();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="w-[380px] bg-white rounded-lg shadow p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
          aria-label={t("login.close")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <h2 className="text-xl font-bold text-gray-900 mb-1 text-center">{t("login.title")}</h2>
        <p className="text-xs text-gray-400 mb-4 text-center">
          {t("login.desc")}
        </p>

        <Link
          href="/login"
          className="block text-center w-full py-2 rounded-md text-sm font-medium bg-primary text-white hover:opacity-90"
        >
          {t("nav.login")}
        </Link>
      </div>
    </div>
  );
}
